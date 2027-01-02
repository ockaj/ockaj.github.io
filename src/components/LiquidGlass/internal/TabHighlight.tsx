import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  animate,
  cancelFrame,
  frame,
  m,
  type MotionValue,
  type Transition,
} from "motion/react";
import { cn } from "cn";
import { useResizeObserver } from "../../../hooks/useResizeObserver";
import { SPRING } from "../../../utils/springConfig";
import Ripple from "./Ripple";
import {
  HIGHLIGHT_RADIUS,
  HIGHLIGHT_TARGET_RADIUS,
  computeOuterHighlightStyle,
  resolveContextHighlightClass,
} from "./liquidGlassUtils";
import type { TabsPhysicsController } from "./liquidGlassStore";
import {
  computeTabSnapshotFromSlice,
  selectPillTargetValue,
  selectTabSnapshotSlice,
  type TabValue,
} from "./tabScaleMath";
import {
  measureElementBoxInContainer,
  resolveContainerTransformScale,
  type MeasuredTabBox,
} from "./tabDragPhysics";
import type { TabOrientation } from "./types";
import type { TabSharedRipple } from "./useTabsShell";

const INSTANT_TRANSITION = { duration: 0 } as const;
const BOX_EPSILON_PX = 0.05;

function boxesEqual(
  prev: ReadonlyMap<TabValue, MeasuredTabBox>,
  next: ReadonlyMap<TabValue, MeasuredTabBox>,
): boolean {
  if (prev.size !== next.size) return false;
  for (const [key, nextBox] of next.entries()) {
    const prevBox = prev.get(key);
    if (
      !prevBox ||
      Math.abs(prevBox.left - nextBox.left) > BOX_EPSILON_PX ||
      Math.abs(prevBox.top - nextBox.top) > BOX_EPSILON_PX ||
      Math.abs(prevBox.width - nextBox.width) > BOX_EPSILON_PX ||
      Math.abs(prevBox.height - nextBox.height) > BOX_EPSILON_PX
    ) {
      return false;
    }
  }
  return true;
}

interface DesktopHighlightInnerProps {
  effectiveRoundedClass: string;
  innerHighlightClass: string;
  innerHighlightStyle?: CSSProperties;
  width: number;
  height: number;
  willChange: boolean;
  isInstant: boolean;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  targetScaleX: number;
  targetScaleY: number;
  scaleSpringX: Transition;
  scaleSpringY: Transition;
  ripple: TabSharedRipple | null;
}

function DesktopHighlightInner({
  effectiveRoundedClass,
  innerHighlightClass,
  innerHighlightStyle,
  width,
  height,
  willChange,
  isInstant,
  scaleX,
  scaleY,
  targetScaleX,
  targetScaleY,
  scaleSpringX,
  scaleSpringY,
  ripple,
}: Readonly<DesktopHighlightInnerProps>) {
  useEffect(() => {
    return () => {
      scaleX.stop();
      scaleY.stop();
    };
  }, [scaleX, scaleY]);

  useLayoutEffect(() => {
    if (isInstant) {
      if (scaleX.get() !== targetScaleX) {
        scaleX.jump(targetScaleX);
      }
      if (scaleY.get() !== targetScaleY) {
        scaleY.jump(targetScaleY);
      }
      return;
    }
    if (
      !scaleX.isAnimating() &&
      scaleX.get() === targetScaleX &&
      !scaleY.isAnimating() &&
      scaleY.get() === targetScaleY
    ) {
      return;
    }
    animate(scaleX, targetScaleX, scaleSpringX);
    animate(scaleY, targetScaleY, scaleSpringY);
  }, [
    isInstant,
    scaleX,
    scaleY,
    targetScaleX,
    targetScaleY,
    scaleSpringX,
    scaleSpringY,
  ]);

  const radiusVars = computeOuterHighlightStyle(
    effectiveRoundedClass,
    width,
    height,
    willChange,
  );

  return (
    <m.span
      className={innerHighlightClass}
      style={
        {
          ...radiusVars,
          "--scale-x": scaleX,
          "--scale-y": scaleY,
          "--target-radius": HIGHLIGHT_TARGET_RADIUS,
          scaleX,
          scaleY,
          borderRadius: HIGHLIGHT_RADIUS,
          transformOrigin: "center center",
          ...innerHighlightStyle,
        } as unknown as CSSProperties
      }
    >
      {ripple && !isInstant ? (
        <Ripple
          rippleX={ripple.rippleX}
          rippleY={ripple.rippleY}
          rippleScale={ripple.rippleScale}
          rippleOpacity={ripple.rippleOpacity}
          rippleWillChange={ripple.rippleWillChange}
        />
      ) : null}
    </m.span>
  );
}

interface MobileHighlightInnerProps {
  innerHighlightClass: string;
  innerHighlightStyle?: CSSProperties;
  isInstant: boolean;
  targetScaleX: number;
  targetScaleY: number;
  scaleSpringX: Transition;
  scaleSpringY: Transition;
  ripple: TabSharedRipple | null;
}

function MobileHighlightInner({
  innerHighlightClass,
  innerHighlightStyle,
  isInstant,
  targetScaleX,
  targetScaleY,
  scaleSpringX,
  scaleSpringY,
  ripple,
}: Readonly<MobileHighlightInnerProps>) {
  return (
    <m.span
      initial={false}
      animate={{
        scaleX: targetScaleX,
        scaleY: targetScaleY,
      }}
      transition={
        isInstant
          ? INSTANT_TRANSITION
          : { scaleX: scaleSpringX, scaleY: scaleSpringY }
      }
      style={{
        transformOrigin: "center center",
        ...innerHighlightStyle,
      }}
      className={innerHighlightClass}
    >
      {ripple && !isInstant ? (
        <Ripple
          rippleX={ripple.rippleX}
          rippleY={ripple.rippleY}
          rippleScale={ripple.rippleScale}
          rippleOpacity={ripple.rippleOpacity}
          rippleWillChange={ripple.rippleWillChange}
        />
      ) : null}
    </m.span>
  );
}

interface TabHighlightProps {
  controller: TabsPhysicsController;
  containerRef: RefObject<HTMLDivElement | null>;
  getTabElements: () => ReadonlyMap<TabValue, HTMLButtonElement>;
  registerMeasureCallback: (fn: (() => void) | null) => void;
  orientation: TabOrientation;
  isMobileNav: boolean;
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  disableAnimation: boolean;
  effectiveRoundedClass: string;
  contextHighlightClass: string;
  contextHighlightStyle?: CSSProperties;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  ripple: TabSharedRipple | null;
}

export function TabHighlight({
  controller,
  containerRef,
  getTabElements,
  registerMeasureCallback,
  orientation,
  isMobileNav,
  isTouchDevice,
  prefersReducedMotion,
  disableAnimation,
  effectiveRoundedClass,
  contextHighlightClass,
  contextHighlightStyle,
  scaleX,
  scaleY,
  ripple,
}: Readonly<TabHighlightProps>) {
  const isInstant = prefersReducedMotion || disableAnimation;
  const [boxes, setBoxes] = useState<ReadonlyMap<TabValue, MeasuredTabBox>>(
    () => new Map(),
  );
  const isMeasureScheduledRef = useRef(false);

  const runMeasure = () => {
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

    const nextBoxes = new Map<TabValue, MeasuredTabBox>();
    for (const [val, el] of getTabElements().entries()) {
      const box = measureElementBoxInContainer(
        el,
        containerRect,
        containerScaleX,
        containerScaleY,
      );
      if (box) {
        nextBoxes.set(val, box);
      }
    }

    setBoxes((prev) => (boxesEqual(prev, nextBoxes) ? prev : nextBoxes));
  };

  const flushMeasure = () => {
    isMeasureScheduledRef.current = false;
    runMeasure();
  };

  const scheduleMeasure = () => {
    if (isMeasureScheduledRef.current) return;
    isMeasureScheduledRef.current = true;
    frame.read(flushMeasure);
  };

  useResizeObserver(containerRef, scheduleMeasure);

  const onMountMeasure = useEffectEvent(() => {
    registerMeasureCallback(scheduleMeasure);
    scheduleMeasure();
  });

  const onUnmountMeasure = useEffectEvent(() => {
    registerMeasureCallback(null);
    if (isMeasureScheduledRef.current) {
      isMeasureScheduledRef.current = false;
      cancelFrame(flushMeasure);
    }
  });

  useLayoutEffect(() => {
    onMountMeasure();
    return () => {
      onUnmountMeasure();
    };
  }, []);

  const pillTargetValue = useStore(controller.store, (state) =>
    selectPillTargetValue(state, isTouchDevice),
  );

  const snapshotSlice = useStore(
    controller.store,
    useShallow((state) =>
      selectTabSnapshotSlice(state, pillTargetValue, isTouchDevice),
    ),
  );

  useLayoutEffect(() => {
    ripple?.clearIfNotOwner(pillTargetValue);
  }, [pillTargetValue, ripple]);

  const activeBox = boxes.get(pillTargetValue);
  if (!activeBox) {
    return null;
  }

  const snapshot = computeTabSnapshotFromSlice(
    snapshotSlice,
    { width: activeBox.width, height: activeBox.height },
    {
      orientation,
      isMobileNav,
      prefersReducedMotion: isInstant,
    },
  );

  const resolvedContextHighlightClass = resolveContextHighlightClass(
    contextHighlightClass,
    snapshot.isNavbarActive,
  );

  const innerHighlightClass = cn(
    "absolute inset-0 highlight-pill overflow-hidden",
    effectiveRoundedClass,
    resolvedContextHighlightClass,
  );

  return (
    <m.span
      aria-hidden="true"
      initial={false}
      animate={{
        x: activeBox.left,
        y: activeBox.top,
      }}
      transition={isInstant ? INSTANT_TRANSITION : SPRING.highlight}
      onAnimationComplete={controller.notifyLayoutComplete}
      style={{
        width: activeBox.width,
        height: activeBox.height,
      }}
      className={cn(
        "pointer-events-none absolute top-0 left-0 z-0",
        effectiveRoundedClass,
      )}
    >
      {isMobileNav ? (
        <MobileHighlightInner
          innerHighlightClass={innerHighlightClass}
          innerHighlightStyle={contextHighlightStyle}
          isInstant={isInstant}
          targetScaleX={snapshot.targetScaleX}
          targetScaleY={snapshot.targetScaleY}
          scaleSpringX={snapshot.scaleSpringX}
          scaleSpringY={snapshot.scaleSpringY}
          ripple={ripple}
        />
      ) : (
        <DesktopHighlightInner
          effectiveRoundedClass={effectiveRoundedClass}
          innerHighlightClass={innerHighlightClass}
          innerHighlightStyle={contextHighlightStyle}
          width={activeBox.width}
          height={activeBox.height}
          willChange={snapshot.willChange}
          isInstant={isInstant}
          scaleX={scaleX}
          scaleY={scaleY}
          targetScaleX={snapshot.targetScaleX}
          targetScaleY={snapshot.targetScaleY}
          scaleSpringX={snapshot.scaleSpringX}
          scaleSpringY={snapshot.scaleSpringY}
          ripple={ripple}
        />
      )}
    </m.span>
  );
}
TabHighlight.displayName = "TabHighlight";
