import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import {
  animate,
  cancelFrame,
  clamp,
  frame,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import { SPRING } from "../../../utils/springConfig";
import type { TabsPhysicsController } from "./liquidGlassStore";
import {
  computeConcentricBorderRadius,
  resolveBaseRadiusPx,
} from "./liquidGlassUtils";
import {
  selectPillTargetValue,
  type TabGeometry,
  type TabsPhysicsState,
  type TabValue,
} from "./tabScaleMath";
import {
  TAB_BAR_DECELERATION_RATE,
  BASE_PILL_HEIGHT,
  BASE_PILL_WIDTH,
  DRAG_THRESHOLD_PX,
  areTabsUniformSize,
  clampPillCenterForEdgePull,
  clampPillScaleXForTrack,
  computeBoundarySquish,
  computeDragAccelerationStretch,
  createVelocitySampler,
  interpolateTabField,
  measureElementBoxInContainer,
  projectMomentum,
  resolveContainerTransformScale,
  resolveNearestTab,
  resolveReleaseRecoilVelocity,
  type BoundarySquishResult,
} from "./tabDragPhysics";

const LIVE_PILL_HIT_SLOP = 8;
const CLICK_SUPPRESS_MS = 120;
const DRAG_STRETCH_REF_VELOCITY = 900;
const DRAG_STRETCH_X = 0.12;
const DRAG_STRETCH_Y = 0.07;
const RADIUS_SETTLE_EPSILON = 0.004;
const RIPPLE_ACTIVE_OPACITY_EPSILON = 0.001;

function computeOverdragDistance(
  rawCenter: number,
  tabs: readonly TabGeometry[],
): number {
  if (tabs.length === 0) return 0;
  const first = tabs[0];
  const last = tabs[tabs.length - 1];
  if (rawCenter < first.centerX) {
    return rawCenter - first.centerX;
  }
  if (rawCenter > last.centerX) {
    return rawCenter - last.centerX;
  }
  return 0;
}

function isPointerOutsideElement(
  clientX: number,
  clientY: number,
  rect: DOMRect,
): boolean {
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

interface RecoilHandoff {
  velocity: number;
  spring: typeof SPRING.highlight | typeof SPRING.pillWallRecoil;
}

function resolveCommitDistance(
  remainingPx: number,
  releaseVelocity: number,
  isMotionReduced: boolean,
): number {
  if (isMotionReduced || remainingPx < 8) return 0;
  if (Math.abs(releaseVelocity) < 35 && remainingPx <= DRAG_THRESHOLD_PX + 4) {
    return 0;
  }
  return 1;
}

function shouldCarryFlickStretch(
  overdragPx: number,
  velocity: number,
  remainingPx: number,
  isMotionReduced: boolean,
): boolean {
  return (
    !isMotionReduced &&
    (Math.abs(velocity) > 35 || Math.abs(overdragPx) > 0.5 || remainingPx >= 12)
  );
}

function resolveReleaseRecoilHandoff(
  overdragPx: number,
  releaseVelocity: number,
  isMotionReduced: boolean,
): RecoilHandoff {
  if (isMotionReduced) {
    return { velocity: 0, spring: SPRING.highlight };
  }
  if (Math.abs(overdragPx) > 0.5) {
    return {
      velocity: resolveReleaseRecoilVelocity(overdragPx, releaseVelocity),
      spring: SPRING.pillWallRecoil,
    };
  }
  return {
    velocity: releaseVelocity,
    spring: SPRING.highlight,
  };
}

function resolveWallPinSide(
  rawCenter: number,
  tabs: readonly TabGeometry[],
): number {
  const first = tabs[0];
  if (first && rawCenter < first.centerX) return -1;
  const last = tabs[tabs.length - 1];
  if (last && rawCenter > last.centerX) return 1;
  return 0;
}

interface DragStepPillState {
  center: number;
  scaleX: number;
  scaleY: number;
  wallPinSide: number;
}

function computeDragStepPillState(
  rawCenter: number,
  baseWidth: number,
  currentTabs: readonly TabGeometry[],
  isMotionReduced: boolean,
  squishOut: BoundarySquishResult,
  out: DragStepPillState,
): DragStepPillState {
  if (isMotionReduced) {
    out.center = clampPillCenterForEdgePull(rawCenter, currentTabs);
    out.scaleX = 1;
    out.scaleY = 1;
    out.wallPinSide = 0;
    return out;
  }
  const squish = computeBoundarySquish(
    rawCenter,
    baseWidth,
    currentTabs,
    squishOut,
  );
  out.center = squish.centerX;
  out.scaleX = squish.squishScaleX;
  out.scaleY =
    squish.squishScaleX < 1
      ? 1 + (1 - squish.squishScaleX) * 0.35
      : squish.squishScaleY;
  out.wallPinSide = resolveWallPinSide(rawCenter, currentTabs);
  return out;
}

function handleNonEngagedRelease(
  session: DragSession,
  endEvent: PointerEvent,
  containerEl: HTMLDivElement,
  controller: TabsPhysicsController,
  pillCenterX: MotionValue<number>,
  animatePillTo: (
    x: number,
    v?: number,
    customSpring?: typeof SPRING.highlight | typeof SPRING.pillWallRecoil,
    targetWidth?: number,
  ) => void,
) {
  controller.releaseTab(session.val, session.pointerType);
  const { clientX, clientY } = endEvent;
  frame.read(() => {
    if (
      isPointerOutsideElement(
        clientX,
        clientY,
        containerEl.getBoundingClientRect(),
      )
    ) {
      controller.leaveTabs();
    }
  });
  const targetRect = controller.getTabGeometry(controller.getPillTargetValue());
  if (targetRect && Math.abs(pillCenterX.get() - targetRect.centerX) >= 0.5) {
    animatePillTo(targetRect.centerX, 0, undefined, targetRect.width);
  }
}

interface DragSession {
  val: TabValue;
  pointerId: number;
  pointerType: string;
  startClientX: number;
  grabOffset: number;
  containerLeft: number;
  engaged: boolean;
}

interface UsePillMotionTransformsOptions {
  getTabGeometries: () => readonly TabGeometry[];
  isMotionReduced: boolean;
  enableMobileRadius: boolean;
  effectiveRoundedClass: string;
  layoutVersionMv: MotionValue<number>;
  baseWidthMv: MotionValue<number>;
  baseHeightMv: MotionValue<number>;
  pillCenterX: MotionValue<number>;
  smoothPillWidth: MotionValue<number>;
  dragStretch: MotionValue<number>;
  squishScaleX: MotionValue<number>;
  squishScaleY: MotionValue<number>;
  wallPinSide: MotionValue<number>;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
}

function usePillMotionTransforms({
  getTabGeometries,
  isMotionReduced,
  enableMobileRadius,
  effectiveRoundedClass,
  layoutVersionMv,
  baseWidthMv,
  baseHeightMv,
  pillCenterX,
  smoothPillWidth,
  dragStretch,
  squishScaleX,
  squishScaleY,
  wallPinSide,
  scaleX,
  scaleY,
  rippleScale,
  rippleOpacity,
}: Readonly<UsePillMotionTransformsOptions>) {
  const totalScaleX = useTransform(() => {
    layoutVersionMv.get();
    const tabs = getTabGeometries();
    const baseW = baseWidthMv.get();
    const centerX = pillCenterX.get();
    const morphX = smoothPillWidth.get() / baseW;
    const pin = wallPinSide.get();
    const stretchVal = dragStretch.get();
    const s = isMotionReduced || pin !== 0 ? 0 : stretchVal;
    const tabCount = tabs.length;
    const countMult = tabCount > 0 ? clamp(0.4, 1, (tabCount - 1) / 3) : 1;
    const stretchX = 1 + s * DRAG_STRETCH_X * countMult;
    const squishX = squishScaleX.get();
    const candidate = morphX * scaleX.get() * stretchX * squishX;
    if (pin !== 0 && tabs.length > 0) {
      return candidate;
    }
    return clampPillScaleXForTrack(centerX, baseW, candidate, tabs);
  });

  const pillX = useTransform(() => {
    layoutVersionMv.get();
    const baseW = baseWidthMv.get();
    const centerX = pillCenterX.get();
    const currentScaleX = scaleX.get();
    const currentTotalScaleX = totalScaleX.get();
    const pin = wallPinSide.get();
    if (pin !== 0) {
      const tabs = getTabGeometries();
      if (tabs.length > 0) {
        const halfW = (baseW * currentTotalScaleX) / 2;
        if (pin < 0) {
          const first = tabs[0];
          const overhang = clamp(
            0,
            4.5,
            (first.width * (currentScaleX - 1)) / 2,
          );
          return first.left - overhang + halfW - baseW / 2;
        }
        const last = tabs[tabs.length - 1];
        const overhang = clamp(0, 4.5, (last.width * (currentScaleX - 1)) / 2);
        return last.left + last.width + overhang - halfW - baseW / 2;
      }
    }
    return centerX - baseW / 2;
  });

  const pillHeight = useTransform(() => {
    layoutVersionMv.get();
    const tabs = getTabGeometries();
    return interpolateTabField(
      pillCenterX.get(),
      tabs,
      "height",
      baseHeightMv.get(),
    );
  });

  const pillY = useTransform(() => {
    layoutVersionMv.get();
    const baseH = baseHeightMv.get();
    const tabs = getTabGeometries();
    const top = interpolateTabField(pillCenterX.get(), tabs, "top", 0);
    return top + pillHeight.get() / 2 - baseH / 2;
  });

  const totalScaleY = useTransform(() => {
    layoutVersionMv.get();
    const baseH = baseHeightMv.get();
    const tabCount = getTabGeometries().length;
    const morphY = pillHeight.get() / baseH;
    const pin = wallPinSide.get();
    const stretchVal = dragStretch.get();
    const s = isMotionReduced || pin !== 0 ? 0 : stretchVal;
    const isBinary = tabCount > 0 && tabCount <= 2;
    const countMult = tabCount > 0 ? clamp(0.4, 1, (tabCount - 1) / 3) : 1;
    const stretchY = isBinary ? 1 : 1 - s * DRAG_STRETCH_Y * countMult;
    const squishY = squishScaleY.get();
    return morphY * scaleY.get() * stretchY * squishY;
  });

  const rippleScaleX = useTransform(() => {
    const opacity = rippleOpacity.get();
    const rScale = rippleScale.get();
    const sx = totalScaleX.get();
    if (opacity <= RIPPLE_ACTIVE_OPACITY_EPSILON) {
      return 1;
    }
    return rScale / Math.max(sx, 0.01);
  });

  const rippleScaleY = useTransform(() => {
    const opacity = rippleOpacity.get();
    const rScale = rippleScale.get();
    const sy = totalScaleY.get();
    if (opacity <= RIPPLE_ACTIVE_OPACITY_EPSILON) {
      return 1;
    }
    return rScale / Math.max(sy, 0.01);
  });

  const baseRadiusPx = resolveBaseRadiusPx(effectiveRoundedClass);
  const mobileBorderRadius = useTransform(() => {
    layoutVersionMv.get();
    const baseW = baseWidthMv.get();
    const baseH = baseHeightMv.get();
    const sx = totalScaleX.get();
    const sy = totalScaleY.get();
    const ex = scaleX.get();
    const ey = scaleY.get();
    if (
      !enableMobileRadius ||
      isMotionReduced ||
      (Math.abs(sx - 1) <= RADIUS_SETTLE_EPSILON &&
        Math.abs(sy - 1) <= RADIUS_SETTLE_EPSILON)
    ) {
      return "";
    }
    return computeConcentricBorderRadius(
      baseRadiusPx,
      baseW,
      baseH,
      sx,
      sy,
      ex,
      ey,
    );
  });

  return {
    totalScaleX,
    totalScaleY,
    pillX,
    pillY,
    rippleScaleX,
    rippleScaleY,
    mobileBorderRadius,
  };
}

interface UseDraggableTabsOptions {
  controller: TabsPhysicsController;
  containerRef: RefObject<HTMLDivElement | null>;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
  isMobileNav: boolean;
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  effectiveRoundedClass: string;
  onChange?: (value: TabValue) => void;
  triggerRippleAt: (
    x: number,
    y: number,
    width: number,
    height: number,
  ) => void;
  releaseRipple: () => void;
}

export function useDraggableTabs({
  controller,
  containerRef,
  scaleX,
  scaleY,
  rippleScale,
  rippleOpacity,
  isMobileNav,
  isTouchDevice,
  prefersReducedMotion,
  effectiveRoundedClass,
  onChange,
  triggerRippleAt,
  releaseRipple,
}: Readonly<UseDraggableTabsOptions>) {
  const isMotionReduced = prefersReducedMotion;

  const pillCenterX = useMotionValue(0);
  const targetPillWidth = useMotionValue(BASE_PILL_WIDTH);
  const smoothPillWidth = useSpring(targetPillWidth, SPRING.dragWidth);
  const targetSquishX = useMotionValue(1);
  const targetSquishY = useMotionValue(1);
  const squishScaleX = useSpring(targetSquishX, SPRING.dragStretch);
  const squishScaleY = useSpring(targetSquishY, SPRING.dragStretch);
  const wallPinSide = useMotionValue(0);
  const dragStretchActiveMv = useMotionValue(0);
  const rawPillVelocity = useVelocity(pillCenterX);
  const dragSpeed = useTransform(() => {
    const active = dragStretchActiveMv.get();
    const speed = Math.abs(rawPillVelocity.get());
    if (isMotionReduced || active === 0 || speed < 35) {
      return 0;
    }
    return speed / DRAG_STRETCH_REF_VELOCITY;
  });
  const trailingDragSpeed = useSpring(dragSpeed, SPRING.dragStretch);
  const dragSpeedAccel = useVelocity(trailingDragSpeed);
  const dragStretch = useTransform(() => {
    const accel = dragSpeedAccel.get();
    return isMotionReduced ? 0 : computeDragAccelerationStretch(accel);
  });
  const pillOpacity = useMotionValue(0);
  const layoutVersionMv = useMotionValue(0);
  const baseWidthMv = useMotionValue(BASE_PILL_WIDTH);
  const baseHeightMv = useMotionValue(BASE_PILL_HEIGHT);
  const [hasUnequalTabs, setHasUnequalTabs] = useState(false);

  const transforms = usePillMotionTransforms({
    getTabGeometries: controller.getTabGeometries,
    isMotionReduced,
    enableMobileRadius: isMobileNav && !hasUnequalTabs,
    effectiveRoundedClass,
    layoutVersionMv,
    baseWidthMv,
    baseHeightMv,
    pillCenterX,
    smoothPillWidth,
    dragStretch,
    squishScaleX,
    squishScaleY,
    wallPinSide,
    scaleX,
    scaleY,
    rippleScale,
    rippleOpacity,
  });

  const [velocitySampler] = useState(() => createVelocitySampler());

  const tabElementsRef = useRef<Map<TabValue, HTMLButtonElement> | null>(null);

  const getTabElements = () => {
    if (!tabElementsRef.current) {
      tabElementsRef.current = new Map<TabValue, HTMLButtonElement>();
    }
    return tabElementsRef.current;
  };
  const pendingVelocityRef = useRef(0);
  const pendingSpringRef = useRef<
    typeof SPRING.highlight | typeof SPRING.pillWallRecoil | null
  >(null);
  const syncedReleaseTargetRef = useRef<TabValue | null>(null);
  const animGenRef = useRef(0);
  const isMeasuredRef = useRef(false);
  const hasActiveGrabRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const suppressNextClickRef = useRef(false);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const resetSquishImmediate = () => {
    targetSquishX.jump(1);
    targetSquishY.jump(1);
    squishScaleX.jump(1);
    squishScaleY.jump(1);
    wallPinSide.jump(0);
  };

  const animateSquishToRest = (isReduced: boolean) => {
    if (isReduced) {
      resetSquishImmediate();
      return;
    }
    targetSquishX.set(1);
    targetSquishY.set(1);
  };

  const jumpPillWidth = (width: number) => {
    targetPillWidth.jump(width);
    smoothPillWidth.jump(width);
  };

  const setPillWidth = (width: number) => {
    if (isMotionReduced) {
      jumpPillWidth(width);
    } else {
      targetPillWidth.set(width);
    }
  };

  const stopPillAnimation = (keepAnimatingState = false) => {
    animGenRef.current += 1;
    pendingVelocityRef.current = 0;
    pendingSpringRef.current = null;
    syncedReleaseTargetRef.current = null;
    pillCenterX.stop();
    if (!hasActiveGrabRef.current) {
      dragStretchActiveMv.set(0);
    }
    if (!keepAnimatingState) {
      controller.setPillAnimating(false);
    }
  };

  const animatePillTo = (
    targetX: number,
    velocity = 0,
    customSpring?: typeof SPRING.highlight | typeof SPRING.pillWallRecoil,
    targetWidth?: number,
    keepDragStretch = false,
  ) => {
    stopPillAnimation(true);
    if (isMotionReduced) {
      dragStretchActiveMv.jump(0);
      trailingDragSpeed.jump(0);
      pillCenterX.jump(targetX);
      resetSquishImmediate();
      controller.setPillAnimating(false);
      return;
    }
    const currentX = pillCenterX.get();
    const hasSquish =
      Math.abs(squishScaleX.get() - 1) > 0.005 ||
      Math.abs(squishScaleY.get() - 1) > 0.005 ||
      Math.abs(targetSquishX.get() - 1) > 0.005 ||
      Math.abs(targetSquishY.get() - 1) > 0.005;
    if (
      !hasSquish &&
      Math.abs(targetX - currentX) < 0.25 &&
      Math.abs(velocity) < 10
    ) {
      dragStretchActiveMv.set(0);
      pillCenterX.jump(targetX);
      resetSquishImmediate();
      controller.setPillAnimating(false);
      return;
    }
    const gen = ++animGenRef.current;
    let resolvedWidth = targetWidth;
    if (resolvedWidth === undefined) {
      const nearestVal = resolveNearestTab(
        targetX,
        controller.getTabGeometries(),
      );
      const nearestTab =
        nearestVal !== null ? controller.getTabGeometry(nearestVal) : undefined;
      if (nearestTab && Math.abs(nearestTab.centerX - targetX) < 1) {
        resolvedWidth = nearestTab.width;
      }
    }
    const settleThresholdPx = Math.max(2, (resolvedWidth ?? 100) * 0.03);
    let settledEarly = Math.abs(targetX - currentX) <= settleThresholdPx;

    if (keepDragStretch) {
      dragStretchActiveMv.set(1);
    }
    controller.setPillAnimating(!settledEarly);

    const springConfig = customSpring ?? SPRING.highlight;
    const controls = animate(pillCenterX, targetX, {
      ...springConfig,
      velocity,
      onUpdate: (latest) => {
        if (
          wallPinSide.get() !== 0 &&
          Math.abs(squishScaleX.get() - 1) <= 0.002
        ) {
          wallPinSide.set(0);
        }
        if (
          !settledEarly &&
          animGenRef.current === gen &&
          Math.abs(latest - targetX) <= settleThresholdPx
        ) {
          settledEarly = true;
          controller.setPillAnimating(false);
        }
      },
    });

    if (hasSquish) {
      animateSquishToRest(isMotionReduced);
    }

    const finish = () => {
      if (animGenRef.current === gen) {
        wallPinSide.set(0);
        if (!hasActiveGrabRef.current) {
          dragStretchActiveMv.set(0);
        }
        controller.setPillAnimating(false);
      }
    };
    controls.then(finish, finish);
  };

  const isMeasureScheduledRef = useRef(false);

  const runMeasureTabs = () => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    const containerRect = containerEl.getBoundingClientRect();
    if (containerRect.width <= 0 || containerRect.height <= 0) return;

    const { scaleX: containerScaleX, scaleY: containerScaleY } =
      resolveContainerTransformScale(
        containerRect.width,
        containerRect.height,
        containerEl.offsetWidth,
        containerEl.offsetHeight,
      );

    const nextTabs: TabGeometry[] = [];
    for (const [val, el] of getTabElements().entries()) {
      const box = measureElementBoxInContainer(
        el,
        containerRect,
        containerScaleX,
        containerScaleY,
      );
      if (!box) continue;
      nextTabs.push({
        value: val,
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        centerX: box.left + box.width / 2,
      });
    }
    nextTabs.sort((a, b) => a.centerX - b.centerX);
    controller.setTabGeometries(nextTabs);

    const isUniform = areTabsUniformSize(nextTabs);
    const nextBaseW = isUniform ? nextTabs[0].width : BASE_PILL_WIDTH;
    const nextBaseH = isUniform ? nextTabs[0].height : BASE_PILL_HEIGHT;
    baseWidthMv.jump(nextBaseW);
    baseHeightMv.jump(nextBaseH);
    setHasUnequalTabs(!isUniform && nextTabs.length > 0);
    layoutVersionMv.set(layoutVersionMv.get() + 1);

    if (nextTabs.length === 0) return;

    const targetVal = controller.getPillTargetValue();
    const targetRect = controller.getTabGeometry(targetVal) ?? nextTabs[0];

    if (!isMeasuredRef.current) {
      isMeasuredRef.current = true;
      pillCenterX.jump(targetRect.centerX);
      jumpPillWidth(targetRect.width);
      pillOpacity.jump(1);
      return;
    }

    const storeState = controller.store.getState();
    if (!storeState.isDragging && !hasActiveGrabRef.current) {
      if (storeState.isPillAnimating || pillCenterX.isAnimating()) {
        animatePillTo(
          targetRect.centerX,
          pillCenterX.getVelocity(),
          undefined,
          targetRect.width,
        );
        setPillWidth(targetRect.width);
      } else {
        pillCenterX.jump(targetRect.centerX);
        jumpPillWidth(targetRect.width);
      }
    }
  };

  const flushMeasureTabs = () => {
    isMeasureScheduledRef.current = false;
    runMeasureTabs();
  };

  const measureTabs = () => {
    if (isMeasureScheduledRef.current) return;
    isMeasureScheduledRef.current = true;
    frame.read(flushMeasureTabs);
  };

  const registerTabElement = (val: TabValue, el: HTMLButtonElement | null) => {
    const tabElements = getTabElements();
    if (el) {
      tabElements.set(val, el);
    } else {
      tabElements.delete(val);
    }
  };

  const onInitialMeasure = useEffectEvent(measureTabs);

  useLayoutEffect(() => {
    onInitialMeasure();
  }, []);

  const onSyncPillTarget = useEffectEvent((targetValue: TabValue) => {
    if (!isMeasuredRef.current || hasActiveGrabRef.current) {
      return;
    }
    if (syncedReleaseTargetRef.current === targetValue) {
      syncedReleaseTargetRef.current = null;
      return;
    }
    syncedReleaseTargetRef.current = null;
    const targetRect = controller.getTabGeometry(targetValue);
    if (!targetRect) return;
    const handoffVelocity = pendingVelocityRef.current;
    pendingVelocityRef.current = 0;
    const handoffSpring = pendingSpringRef.current ?? SPRING.highlight;
    pendingSpringRef.current = null;
    animatePillTo(
      targetRect.centerX,
      handoffVelocity,
      handoffSpring,
      targetRect.width,
    );
    setPillWidth(targetRect.width);
  });

  useLayoutEffect(() => {
    let prevTarget = selectPillTargetValue(
      controller.store.getState(),
      isTouchDevice,
    );
    let prevDragging = controller.store.getState().isDragging;

    const handleStoreChange = (state: TabsPhysicsState) => {
      const nextTarget = selectPillTargetValue(state, isTouchDevice);
      const nextDragging = state.isDragging;
      const targetChanged = nextTarget !== prevTarget;
      const dragEnded = prevDragging && !nextDragging;
      prevTarget = nextTarget;
      prevDragging = nextDragging;
      if (!nextDragging && (targetChanged || dragEnded)) {
        onSyncPillTarget(nextTarget);
      }
    };

    if (!prevDragging) {
      onSyncPillTarget(prevTarget);
    }

    return controller.store.subscribe(handleStoreChange);
  }, [controller, isTouchDevice, isMotionReduced]);

  const onCleanupDragState = useEffectEvent(() => {
    if (isMeasureScheduledRef.current) {
      isMeasureScheduledRef.current = false;
      cancelFrame(flushMeasureTabs);
    }
    cleanupListenersRef.current?.();
    cleanupListenersRef.current = null;
    hasActiveGrabRef.current = false;
    dragStretchActiveMv.jump(0);
    trailingDragSpeed.jump(0);
    stopPillAnimation();
    resetSquishImmediate();
    controller.cancelDrag();
    isMeasuredRef.current = false;
    pillOpacity.jump(0);
  });

  useLayoutEffect(() => {
    return () => {
      onCleanupDragState();
    };
  }, []);

  const consumeDragClickSuppression = () => {
    if (!suppressNextClickRef.current) return false;
    suppressNextClickRef.current = false;
    return performance.now() <= suppressClickUntilRef.current;
  };

  const handleTabPointerDown = (
    val: TabValue,
    e: ReactPointerEvent<HTMLButtonElement>,
  ): boolean => {
    if (e.button !== 0 || e.isPrimary === false) return false;

    const containerEl = containerRef.current;
    const tabs = controller.getTabGeometries();
    if (!containerEl || tabs.length === 0) return false;

    const containerRect = containerEl.getBoundingClientRect();
    const liveCenter = pillCenterX.get();
    const liveWidth =
      smoothPillWidth.get() ||
      interpolateTabField(liveCenter, tabs, "width", 120);
    const liveHeight = interpolateTabField(
      liveCenter,
      tabs,
      "height",
      BASE_PILL_HEIGHT,
    );
    const liveTop = interpolateTabField(liveCenter, tabs, "top", 0);
    const localPointerX = e.clientX - containerRect.left;

    const storeState = controller.store.getState();
    const isPillMoving =
      storeState.isPillAnimating ||
      pillCenterX.isAnimating() ||
      storeState.activePhase === "flight" ||
      storeState.isDragging;
    const isLiveHit =
      isPillMoving &&
      localPointerX >= liveCenter - liveWidth / 2 - LIVE_PILL_HIT_SLOP &&
      localPointerX <= liveCenter + liveWidth / 2 + LIVE_PILL_HIT_SLOP;

    const canGrab = controller.canGrabTab(val, isLiveHit, e.pointerType);

    suppressNextClickRef.current = false;

    if (canGrab) {
      const visualLeft = containerRect.left + liveCenter - liveWidth / 2;
      const rippleLocalX =
        ((e.clientX - visualLeft) / Math.max(liveWidth, 1)) * baseWidthMv.get();
      const rippleLocalY =
        ((e.clientY - (containerRect.top + liveTop)) /
          Math.max(liveHeight, 1)) *
        baseHeightMv.get();
      triggerRippleAt(rippleLocalX, rippleLocalY, liveWidth, liveHeight);
    }

    controller.pressTab(val, e.pointerType);

    if (!canGrab) {
      return true;
    }

    stopPillAnimation();
    hasActiveGrabRef.current = true;
    velocitySampler.reset(e.clientX, performance.now());

    const session: DragSession = {
      val,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startClientX: e.clientX,
      grabOffset: localPointerX - liveCenter,
      containerLeft: containerRect.left,
      engaged: false,
    };

    const squishBuf: BoundarySquishResult = {
      centerX: 0,
      squishScaleX: 1,
      squishScaleY: 1,
    };
    const stepBuf: DragStepPillState = {
      center: 0,
      scaleX: 1,
      scaleY: 1,
      wallPinSide: 0,
    };
    let latestMoveClientX = e.clientX;
    let moveFramePending = false;
    let sessionActive = true;

    const applyDragMove = () => {
      const currentTabs = controller.getTabGeometries();
      const rawCenter =
        latestMoveClientX - session.containerLeft - session.grabOffset;

      const step = computeDragStepPillState(
        rawCenter,
        baseWidthMv.get(),
        currentTabs,
        isMotionReduced,
        squishBuf,
        stepBuf,
      );
      pillCenterX.set(step.center);
      if (isMotionReduced) {
        resetSquishImmediate();
      } else {
        wallPinSide.set(step.wallPinSide);
        targetSquishX.set(step.scaleX);
        targetSquishY.set(step.scaleY);
      }

      const nearest = resolveNearestTab(step.center, currentTabs);
      if (nearest !== null) {
        controller.setDragPreview(nearest);
        const nearestRect = controller.getTabGeometry(nearest);
        if (nearestRect) {
          setPillWidth(nearestRect.width);
        }
      }
    };

    const onDragMoveFrame = () => {
      moveFramePending = false;
      if (!sessionActive) return;
      applyDragMove();
    };

    const cancelPendingDragMoveFrame = () => {
      if (moveFramePending) {
        cancelFrame(onDragMoveFrame);
        moveFramePending = false;
      }
    };

    const cleanupSession = (preserveDragStretch = false) => {
      sessionActive = false;
      cancelPendingDragMoveFrame();
      hasActiveGrabRef.current = false;
      if (!preserveDragStretch) {
        dragStretchActiveMv.set(0);
      }
      releaseRipple();
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
      window.removeEventListener("blur", onWindowBlur);
      cleanupListenersRef.current = null;
      try {
        if (containerEl.hasPointerCapture(session.pointerId)) {
          containerEl.releasePointerCapture(session.pointerId);
        }
      } catch {
        // Ignore if browser already released implicit capture
      }
    };

    const onWindowPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== session.pointerId) return;
      const dx = moveEvent.clientX - session.startClientX;

      if (!session.engaged) {
        if (Math.abs(dx) < DRAG_THRESHOLD_PX) return;
        session.engaged = true;
        session.grabOffset += Math.sign(dx) * DRAG_THRESHOLD_PX;
        dragStretchActiveMv.set(1);
        try {
          containerEl.setPointerCapture(session.pointerId);
        } catch {
          // Ignore in synthetic environments without active pointerId
        }
        const currentTabs = controller.getTabGeometries();
        const rawInitialCenter =
          moveEvent.clientX - session.containerLeft - session.grabOffset;
        const initialCenter = isMotionReduced
          ? clampPillCenterForEdgePull(rawInitialCenter, currentTabs)
          : computeBoundarySquish(
              rawInitialCenter,
              baseWidthMv.get(),
              currentTabs,
              squishBuf,
            ).centerX;
        const initialPreview =
          resolveNearestTab(initialCenter, currentTabs) ?? session.val;
        controller.startDrag(initialPreview);
      }

      latestMoveClientX = moveEvent.clientX;
      velocitySampler.push(moveEvent.clientX, performance.now());

      if (!moveFramePending) {
        moveFramePending = true;
        frame.update(onDragMoveFrame);
      }
    };

    const onWindowPointerEnd = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== session.pointerId) return;
      const isCancel = endEvent.type === "pointercancel";
      const endNow = performance.now();

      if (session.engaged && !isCancel) {
        latestMoveClientX = endEvent.clientX;
        cancelPendingDragMoveFrame();
        applyDragMove();
        velocitySampler.push(endEvent.clientX, endNow);
      }

      const keepStretchOnRelease =
        session.engaged && !isCancel && !isMotionReduced;
      cleanupSession(keepStretchOnRelease);
      const currentTabs = controller.getTabGeometries();

      if (!session.engaged) {
        handleNonEngagedRelease(
          session,
          endEvent,
          containerEl,
          controller,
          pillCenterX,
          animatePillTo,
        );
        return;
      }

      if (isCancel) {
        if (isMotionReduced || Math.abs(squishScaleX.get() - 1) <= 0.002) {
          wallPinSide.set(0);
        }
        controller.cancelDrag();
        animateSquishToRest(isMotionReduced);
        return;
      }

      suppressNextClickRef.current = true;
      suppressClickUntilRef.current = endNow + CLICK_SUPPRESS_MS;

      const rawCenter =
        endEvent.clientX - session.containerLeft - session.grabOffset;
      const overdragPx = computeOverdragDistance(rawCenter, currentTabs);
      const releaseVelocity = isMotionReduced
        ? 0
        : velocitySampler.sample(endNow);
      const handoff = resolveReleaseRecoilHandoff(
        overdragPx,
        releaseVelocity,
        isMotionReduced,
      );

      if (isMotionReduced || Math.abs(squishScaleX.get() - 1) <= 0.002) {
        wallPinSide.set(0);
      }
      animateSquishToRest(isMotionReduced);

      const liveX = pillCenterX.get();
      const projectedX = isMotionReduced
        ? liveX
        : liveX + projectMomentum(releaseVelocity, TAB_BAR_DECELERATION_RATE);
      const targetTab =
        resolveNearestTab(projectedX, currentTabs) ??
        controller.store.getState().activeValue;
      const targetRect = controller.getTabGeometry(targetTab);
      const remainingPx = targetRect ? Math.abs(targetRect.centerX - liveX) : 0;
      const explicitDistance = resolveCommitDistance(
        remainingPx,
        releaseVelocity,
        isMotionReduced,
      );
      const hasFlickCarry = shouldCarryFlickStretch(
        overdragPx,
        handoff.velocity,
        remainingPx,
        isMotionReduced,
      );

      if (targetRect) {
        animatePillTo(
          targetRect.centerX,
          handoff.velocity,
          handoff.spring,
          targetRect.width,
          hasFlickCarry,
        );
        setPillWidth(targetRect.width);
        syncedReleaseTargetRef.current = targetTab;
      } else {
        dragStretchActiveMv.set(0);
        pendingVelocityRef.current = handoff.velocity;
        pendingSpringRef.current = handoff.spring;
      }

      controller.commitDrag(targetTab, explicitDistance);
      const { clientX, clientY } = endEvent;
      frame.read(() => {
        if (
          isPointerOutsideElement(
            clientX,
            clientY,
            containerEl.getBoundingClientRect(),
          )
        ) {
          controller.leaveTabs();
        }
      });
      onChange?.(targetTab);
    };

    const onWindowBlur = () => {
      cleanupSession();
      wallPinSide.set(0);
      controller.cancelDrag();
      animateSquishToRest(isMotionReduced);
    };

    cleanupListenersRef.current?.();
    cleanupListenersRef.current = cleanupSession;
    window.addEventListener("pointermove", onWindowPointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    window.addEventListener("blur", onWindowBlur);
    return true;
  };

  const getTabDimensionsForValue = (val: TabValue) => {
    const match = controller.getTabGeometry(val);
    return match
      ? { width: match.width, height: match.height }
      : { width: 120, height: BASE_PILL_HEIGHT };
  };

  const isGrabActive = () => hasActiveGrabRef.current;

  return {
    pillX: transforms.pillX,
    pillY: transforms.pillY,
    totalScaleX: transforms.totalScaleX,
    totalScaleY: transforms.totalScaleY,
    rippleScaleX: transforms.rippleScaleX,
    rippleScaleY: transforms.rippleScaleY,
    mobileBorderRadius: transforms.mobileBorderRadius,
    pillOpacity,
    hasUnequalTabs,
    baseWidthMv,
    baseHeightMv,
    isGrabActive,
    measureTabs,
    registerTabElement,
    handleTabPointerDown,
    consumeDragClickSuppression,
    getTabDimensionsForValue,
  };
}
