import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  cancelFrame,
  frame,
  useMotionValue,
  type FrameData,
  type MotionValue,
  type Process,
} from "motion/react";
import { useResizeObserver } from "../../../hooks/useResizeObserver";
import { SPRING } from "../../../utils/springConfig";
import { glassFeel } from "./config";
import { getEntryDimensions } from "./liquidGlassUtils";
import {
  createGlassGestureEngine,
  type GlassPhysicsTargets,
  type LiquidGlassPhysicsParams,
} from "./glassGestureEngine";

interface SpringPreset {
  readonly stiffness: number;
  readonly damping: number;
  readonly mass?: number;
}

type SpringDampingMode = 0 | 1 | 2;
const SPRING_MODE_CRITICAL: SpringDampingMode = 0;
const SPRING_MODE_OVERDAMPED: SpringDampingMode = 1;
const SPRING_MODE_UNDERDAMPED: SpringDampingMode = 2;

interface AnalyticalSpringState {
  value: number;
  target: number;
  velocity: number;
  stiffness: number;
  half: number;
  mode: SpringDampingMode;
  omega: number;
  invOmega: number;
  r1: number;
  r2: number;
  invDeltaR: number;
  restDelta: number;
  restSpeed: number;
  activeIdx: number;
  presetRef: SpringPreset | null;
  mv: MotionValue<number>;
  onSettled?: () => void;
}

interface TunableSpring {
  readonly state: AnalyticalSpringState;
  tune: (preset: SpringPreset) => void;
  set: (target: number) => void;
  stop: () => void;
}

/**
 * Packed flat array of active springs integrated directly inside Motion's
 * `frame.update` phase (O(1) swap-pop, zero per-frame allocations, zero
 * competing rAF loop).
 */
const activeSprings: AnalyticalSpringState[] = [];
let springLoopRunning = false;

function removeActiveSpring(s: AnalyticalSpringState): void {
  const idx = s.activeIdx;
  if (idx === -1) return;
  const last = activeSprings.pop();
  if (last && last !== s) {
    activeSprings[idx] = last;
    last.activeIdx = idx;
  }
  s.activeIdx = -1;
}

function advanceSpring(s: AnalyticalSpringState, dt: number): void {
  const x = s.value - s.target;
  const v = s.velocity;
  const half = s.half;

  if (s.mode === SPRING_MODE_UNDERDAMPED) {
    const decay = Math.exp(-half * dt);
    const angle = s.omega * dt;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    s.value = s.target + decay * (x * cos + (v + half * x) * s.invOmega * sin);
    s.velocity =
      decay * (v * cos - (half * v + s.stiffness * x) * s.invOmega * sin);
    return;
  }

  if (s.mode === SPRING_MODE_OVERDAMPED) {
    const e1 = Math.exp(s.r1 * dt);
    const e2 = Math.exp(s.r2 * dt);
    const a = (v - s.r2 * x) * s.invDeltaR;
    const b = x - a;
    s.value = s.target + a * e1 + b * e2;
    s.velocity = a * s.r1 * e1 + b * s.r2 * e2;
    return;
  }

  const decay = Math.exp(-half * dt);
  const b = v + half * x;
  s.value = s.target + decay * (x + b * dt);
  s.velocity = decay * (v - half * b * dt);
}

function tickActiveSprings(frameData: FrameData): void {
  const dt = frameData.delta / 1000;

  // Iterate backward so O(1) swap-pop removals never skip elements
  for (let i = activeSprings.length - 1; i >= 0; i--) {
    const s = activeSprings[i];
    advanceSpring(s, dt);
    if (
      Math.abs(s.value - s.target) <= s.restDelta &&
      Math.abs(s.velocity) <= s.restSpeed
    ) {
      s.value = s.target;
      s.velocity = 0;
      removeActiveSpring(s);
      s.mv.set(s.value);
      s.onSettled?.();
    } else {
      s.mv.set(s.value);
    }
  }

  if (activeSprings.length === 0) {
    springLoopRunning = false;
    cancelFrame(tickActiveSprings);
  }
}

function wakeSpringLoop(): void {
  if (springLoopRunning) return;
  springLoopRunning = true;
  frame.update(tickActiveSprings, true);
}

function applySpringPreset(
  s: AnalyticalSpringState,
  preset: SpringPreset,
): void {
  if (s.presetRef === preset) return;
  s.presetRef = preset;
  const mass = preset.mass ?? 1;
  const k = preset.stiffness / mass;
  const c = preset.damping / mass;
  const half = c / 2;
  const discriminant = half * half - k;

  s.stiffness = k;
  s.half = half;

  if (Math.abs(discriminant) < 1e-4) {
    s.mode = SPRING_MODE_CRITICAL;
    s.omega = 0;
    s.invOmega = 0;
    s.r1 = -half;
    s.r2 = -half;
    s.invDeltaR = 0;
  } else if (discriminant > 0) {
    const root = Math.sqrt(discriminant);
    s.mode = SPRING_MODE_OVERDAMPED;
    s.omega = 0;
    s.invOmega = 0;
    s.r1 = -half + root;
    s.r2 = -half - root;
    s.invDeltaR = 1 / (s.r1 - s.r2);
  } else {
    const omega = Math.sqrt(-discriminant);
    s.mode = SPRING_MODE_UNDERDAMPED;
    s.omega = omega;
    s.invOmega = 1 / omega;
    s.r1 = 0;
    s.r2 = 0;
    s.invDeltaR = 0;
  }
}

function createTunableSpring(
  mv: MotionValue<number>,
  initialPreset: SpringPreset,
  restDelta: number,
  restSpeed: number,
  onSettled?: () => void,
): TunableSpring {
  const initial = mv.get();
  const state: AnalyticalSpringState = {
    value: initial,
    target: initial,
    velocity: 0,
    stiffness: 0,
    half: 0,
    mode: SPRING_MODE_CRITICAL,
    omega: 0,
    invOmega: 0,
    r1: 0,
    r2: 0,
    invDeltaR: 0,
    restDelta,
    restSpeed,
    activeIdx: -1,
    presetRef: null,
    mv,
    onSettled,
  };
  applySpringPreset(state, initialPreset);

  return {
    state,
    tune: (preset) => {
      applySpringPreset(state, preset);
    },
    set: (target) => {
      if (state.target === target && state.activeIdx !== -1) {
        return;
      }
      state.target = target;
      if (
        (typeof document !== "undefined" && document.hidden) ||
        (Math.abs(state.value - target) <= state.restDelta &&
          Math.abs(state.velocity) <= state.restSpeed)
      ) {
        state.value = target;
        state.velocity = 0;
        removeActiveSpring(state);
        if (state.mv.get() !== target) {
          state.mv.set(target);
        }
        return;
      }
      if (state.activeIdx === -1) {
        state.activeIdx = activeSprings.length;
        activeSprings.push(state);
      }
      wakeSpringLoop();
    },
    stop: () => {
      removeActiveSpring(state);
    },
  };
}

interface UseLiquidGlassPhysicsOptions extends LiquidGlassPhysicsParams {
  onPointerDownRect?: (rect: DOMRect, clientX: number, clientY: number) => void;
  onPointerMoveRect?: (rect: DOMRect, clientX: number, clientY: number) => void;
  onPointerEnd?: () => void;
}

export function useLiquidGlassPhysics({
  effectiveMagnetic,
  effectiveSpringScale = true,
  magneticStrength,
  enableSheen = true,
  onPointerDownRect,
  onPointerMoveRect,
  onPointerEnd,
}: UseLiquidGlassPhysicsOptions) {
  const elementRef = useRef<HTMLElement | null>(null);
  const width = useMotionValue(120);
  const height = useMotionValue(36);
  const willChange = useMotionValue<"transform" | "auto">("auto");
  const [isHovered, setIsHovered] = useState(false);

  const [engine] = useState(() =>
    createGlassGestureEngine({
      effectiveMagnetic,
      effectiveSpringScale,
      magneticStrength,
      enableSheen,
    }),
  );

  useLayoutEffect(() => {
    engine.configure({
      effectiveMagnetic,
      effectiveSpringScale,
      magneticStrength,
      enableSheen,
    });
  }, [
    engine,
    effectiveMagnetic,
    effectiveSpringScale,
    magneticStrength,
    enableSheen,
  ]);

  const disposedRef = useRef(false);
  const isKeyboardHoldingRef = useRef(false);
  const holdListenersCleanupRef = useRef<(() => void) | null>(null);
  const downFrameRef = useRef<Process | null>(null);
  const enterFrameRef = useRef<Process | null>(null);
  const mouseMoveFrameRef = useRef<Process | null>(null);
  const cachedRectRef = useRef<{
    rect: DOMRect | null;
    scrollX: number;
    scrollY: number;
  }>({ rect: null, scrollX: 0, scrollY: 0 });
  const pendingMoveRef = useRef({
    pointerId: -1,
    clientX: 0,
    clientY: 0,
    dirty: false,
  });
  const pendingMouseRef = useRef<{
    target: HTMLElement | null;
    clientX: number;
    clientY: number;
    dirty: boolean;
  }>({ target: null, clientX: 0, clientY: 0, dirty: false });

  const springPullX = useMotionValue(0);
  const springPullY = useMotionValue(0);
  const springScaleX = useMotionValue(1);
  const springScaleY = useMotionValue(1);
  const springX = useMotionValue(0);
  const springY = useMotionValue(0);
  const sheenOpacity = useMotionValue(0);
  const springHolding = useMotionValue(0);

  const [springs] = useState(() => {
    let holding = false;
    const checkTransformSettled = () => {
      if (
        !holding &&
        pullX.state.activeIdx === -1 &&
        pullY.state.activeIdx === -1 &&
        scaleX.state.activeIdx === -1 &&
        scaleY.state.activeIdx === -1
      ) {
        willChange.set("auto");
      }
    };

    const pullX = createTunableSpring(
      springPullX,
      glassFeel.pointer.release,
      0.05,
      0.5,
      checkTransformSettled,
    );
    const pullY = createTunableSpring(
      springPullY,
      glassFeel.pointer.release,
      0.05,
      0.5,
      checkTransformSettled,
    );
    const scaleX = createTunableSpring(
      springScaleX,
      glassFeel.pointer.release,
      1e-4,
      1e-3,
      checkTransformSettled,
    );
    const scaleY = createTunableSpring(
      springScaleY,
      glassFeel.pointer.releaseY,
      1e-4,
      1e-3,
      checkTransformSettled,
    );

    return {
      isHolding: () => holding,
      setHolding: (next: boolean) => {
        holding = next;
      },
      pullX,
      pullY,
      scaleX,
      scaleY,
      x: createTunableSpring(springX, SPRING.glassMouse, 0.25, 2.0),
      y: createTunableSpring(springY, SPRING.glassMouse, 0.25, 2.0),
      sheenOpacity: createTunableSpring(
        sheenOpacity,
        SPRING.glassOpacity,
        1e-3,
        1e-2,
      ),
      holding: createTunableSpring(
        springHolding,
        SPRING.glassPress,
        1e-3,
        1e-2,
      ),
      checkTransformSettled,
    };
  });

  useEffect(() => {
    disposedRef.current = false;
    const pendingMouse = pendingMouseRef.current;
    return () => {
      disposedRef.current = true;
      isKeyboardHoldingRef.current = false;
      holdListenersCleanupRef.current?.();
      holdListenersCleanupRef.current = null;
      if (downFrameRef.current) {
        cancelFrame(downFrameRef.current);
        downFrameRef.current = null;
      }
      if (enterFrameRef.current) {
        cancelFrame(enterFrameRef.current);
        enterFrameRef.current = null;
      }
      if (mouseMoveFrameRef.current) {
        cancelFrame(mouseMoveFrameRef.current);
        mouseMoveFrameRef.current = null;
      }
      pendingMouse.target = null;
      pendingMouse.dirty = false;
      springs.pullX.stop();
      springs.pullY.stop();
      springs.scaleX.stop();
      springs.scaleY.stop();
      springs.x.stop();
      springs.y.stop();
      springs.sheenOpacity.stop();
      springs.holding.stop();
      engine.destroy();
    };
  }, [engine, springs]);

  const steerSheen = (targets: GlassPhysicsTargets, preset: SpringPreset) => {
    if (!enableSheen) return;
    springs.x.tune(preset);
    springs.y.tune(preset);
    springs.x.set(targets.mouseX);
    springs.y.set(targets.mouseY);
    springs.sheenOpacity.set(targets.sheenOpacity);
    springs.holding.set(targets.holding);
  };

  const steerTransform = (
    targets: GlassPhysicsTargets,
    mode: "press" | "release",
  ) => {
    const feel =
      glassFeel[targets.pointerType === "touch" ? "touch" : "pointer"];
    const isRelease = mode === "release";
    const isActiveTransform = effectiveMagnetic || effectiveSpringScale;

    if (isActiveTransform && willChange.get() !== "transform") {
      willChange.set("transform");
    }

    if (effectiveMagnetic) {
      const pullPreset = isRelease ? feel.release : feel.press;
      springs.pullX.tune(pullPreset);
      springs.pullY.tune(pullPreset);
      springs.pullX.set(targets.pullX);
      springs.pullY.set(targets.pullY);
    }

    if (effectiveSpringScale) {
      springs.scaleX.tune(isRelease ? feel.release : feel.press);
      springs.scaleY.tune(isRelease ? feel.releaseY : feel.press);
      springs.scaleX.set(targets.scaleX);
      springs.scaleY.set(targets.scaleY);
    }

    if (isRelease && isActiveTransform) {
      springs.checkTransformSettled();
    }

    steerSheen(targets, isRelease ? SPRING.glassMouse : feel.press);
  };

  const syncDimensions = (dims: { width: number; height: number }) => {
    if (width.get() !== dims.width) width.set(dims.width);
    if (height.get() !== dims.height) height.set(dims.height);
  };

  const cacheRect = (rect: DOMRect) => {
    const c = cachedRectRef.current;
    c.rect = rect;
    c.scrollX = window.scrollX;
    c.scrollY = window.scrollY;
  };

  const getValidCachedRect = (): DOMRect | null => {
    const c = cachedRectRef.current;
    return c.rect &&
      c.scrollX === window.scrollX &&
      c.scrollY === window.scrollY
      ? c.rect
      : null;
  };

  const handleResize = (entry: ResizeObserverEntry) => {
    cachedRectRef.current.rect = null;
    const { width: nextWidth, height: nextHeight } = getEntryDimensions(entry);
    const committed = engine.resize(nextWidth, nextHeight, syncDimensions);
    if (committed) {
      syncDimensions(committed);
    }
  };

  useResizeObserver(isHovered && enableSheen ? elementRef : null, handleResize);

  const detachHoldListeners = () => {
    holdListenersCleanupRef.current?.();
    holdListenersCleanupRef.current = null;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || e.isPrimary === false) return;
    if (!effectiveMagnetic && !effectiveSpringScale && !enableSheen) return;
    const rawTarget = e.target instanceof Element ? e.target : null;
    if (rawTarget?.closest(":disabled, [aria-disabled='true']")) return;

    isKeyboardHoldingRef.current = false;
    const target = e.currentTarget;
    const {
      pointerId,
      pointerType: rawType,
      button,
      isPrimary,
      clientX,
      clientY,
    } = e;
    springs.setHolding(true);
    detachHoldListeners();

    const pendingMove = pendingMoveRef.current;
    pendingMove.pointerId = pointerId;
    pendingMove.dirty = false;
    let moveFrameProcess: Process | null = null;
    let releasedBeforeRead = false;

    const flushPendingMove = () => {
      if (disposedRef.current || !pendingMove.dirty) return;
      pendingMove.dirty = false;
      const moveRect = getValidCachedRect();
      if (moveRect) {
        onPointerMoveRect?.(moveRect, pendingMove.clientX, pendingMove.clientY);
      }
      const next = engine.pointerMove(pendingMove);
      if (!next) return;
      steerTransform(next, "press");
    };

    const onWindowPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      pendingMove.clientX = moveEvent.clientX;
      pendingMove.clientY = moveEvent.clientY;
      pendingMove.dirty = true;
      if (moveFrameProcess) return;
      // Runs in `frame.read`, immediately before `frame.update` integrates
      // active springs and `frame.render` flushes GPU transforms on the same frame.
      moveFrameProcess = frame.read(() => {
        moveFrameProcess = null;
        flushPendingMove();
      });
    };

    const onEndHold = (endEvent?: Event) => {
      const pointerEvent =
        endEvent && "pointerId" in endEvent
          ? (endEvent as PointerEvent)
          : undefined;
      if (pointerEvent && pointerEvent.pointerId !== pointerId) return;

      const isCancelOrBlur =
        endEvent?.type === "pointercancel" || endEvent?.type === "blur";
      releasedBeforeRead = true;
      if (isCancelOrBlur && downFrameRef.current) {
        cancelFrame(downFrameRef.current);
        downFrameRef.current = null;
      }

      if (!isCancelOrBlur && pendingMove.dirty) {
        flushPendingMove();
      } else {
        pendingMove.dirty = false;
      }

      detachHoldListeners();
      springs.setHolding(false);
      onPointerEnd?.();
      if (disposedRef.current) return;

      const next = engine.pointerUpOrCancel({
        pointerId: pointerEvent?.pointerId,
        clientX: pointerEvent?.clientX,
        clientY: pointerEvent?.clientY,
        liveRect: getValidCachedRect(),
      });
      if (!next) return;
      steerTransform(next, "release");
      setIsHovered(next.isHovered);
    };

    window.addEventListener("pointermove", onWindowPointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", onEndHold);
    window.addEventListener("pointercancel", onEndHold);
    window.addEventListener("blur", onEndHold);

    holdListenersCleanupRef.current = () => {
      pendingMove.dirty = false;
      if (moveFrameProcess) {
        cancelFrame(moveFrameProcess);
        moveFrameProcess = null;
      }
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onEndHold);
      window.removeEventListener("pointercancel", onEndHold);
      window.removeEventListener("blur", onEndHold);
    };

    const applyPointerDown = (rect: DOMRect) => {
      onPointerDownRect?.(rect, clientX, clientY);
      const next = engine.pointerDown({
        pointerId,
        pointerType: rawType,
        button,
        isPrimary,
        clientX,
        clientY,
        rect,
      });
      if (!next) return;
      syncDimensions(next.dimensions);
      steerTransform(next, "press");
    };

    if (downFrameRef.current) {
      cancelFrame(downFrameRef.current);
      downFrameRef.current = null;
    }

    const cachedRect = getValidCachedRect();
    if (cachedRect) {
      applyPointerDown(cachedRect);
    } else {
      downFrameRef.current = frame.read(() => {
        downFrameRef.current = null;
        if (disposedRef.current) return;
        const rect = target.getBoundingClientRect();
        cacheRect(rect);
        if (releasedBeforeRead) {
          onPointerDownRect?.(rect, clientX, clientY);
          onPointerEnd?.();
          return;
        }
        applyPointerDown(rect);
      });
    }
  };

  const handleMouseEnter = (e: ReactMouseEvent<HTMLElement>) => {
    const currentTarget = e.currentTarget;
    const { clientX, clientY } = e;
    setIsHovered(true);
    if (!enableSheen) return;

    if (enterFrameRef.current) {
      cancelFrame(enterFrameRef.current);
    }
    enterFrameRef.current = frame.read(() => {
      enterFrameRef.current = null;
      if (disposedRef.current || !currentTarget) return;
      const rect = currentTarget.getBoundingClientRect();
      cacheRect(rect);
      const next = engine.mouseEnter({ clientX, clientY, rect });
      if (!next) return;
      syncDimensions(next.dimensions);
      steerSheen(next, SPRING.glassMouse);
    });
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    if (springs.isHolding() || !enableSheen) return;
    const pending = pendingMouseRef.current;
    pending.target = e.currentTarget;
    pending.clientX = e.clientX;
    pending.clientY = e.clientY;
    pending.dirty = true;
    if (mouseMoveFrameRef.current) return;

    mouseMoveFrameRef.current = frame.read(() => {
      mouseMoveFrameRef.current = null;
      const latest = pendingMouseRef.current;
      if (disposedRef.current || !latest.dirty || !latest.target) return;
      latest.dirty = false;
      let rect = getValidCachedRect();
      if (!rect) {
        rect = latest.target.getBoundingClientRect();
        cacheRect(rect);
      }
      const next = engine.mouseMove({
        clientX: latest.clientX,
        clientY: latest.clientY,
        rect,
      });
      if (!next) return;
      steerSheen(next, SPRING.glassMouse);
    });
  };

  const handleMouseLeave = () => {
    pendingMouseRef.current.target = null;
    pendingMouseRef.current.dirty = false;
    if (mouseMoveFrameRef.current) {
      cancelFrame(mouseMoveFrameRef.current);
      mouseMoveFrameRef.current = null;
    }
    const next = engine.mouseLeave();
    if (!next) return;
    cachedRectRef.current.rect = null;
    setIsHovered(false);
    steerSheen(next, SPRING.glassMouse);
  };

  const triggerKeyboardPress = (
    rect: DOMRect,
    clientX: number,
    clientY: number,
  ) => {
    if (disposedRef.current || springs.isHolding()) return;
    if (!effectiveMagnetic && !effectiveSpringScale && !enableSheen) return;
    cacheRect(rect);
    isKeyboardHoldingRef.current = true;
    springs.setHolding(true);
    onPointerDownRect?.(rect, clientX, clientY);
    const next = engine.pointerDown({
      pointerId: -1,
      pointerType: "mouse",
      button: 0,
      isPrimary: true,
      clientX,
      clientY,
      rect,
    });
    if (!next) {
      isKeyboardHoldingRef.current = false;
      springs.setHolding(false);
      onPointerEnd?.();
      return;
    }
    syncDimensions(next.dimensions);
    steerTransform(next, "press");
  };

  const releaseKeyboardPress = () => {
    if (disposedRef.current || !isKeyboardHoldingRef.current) return;
    isKeyboardHoldingRef.current = false;
    springs.setHolding(false);
    onPointerEnd?.();
    const next = engine.pointerUpOrCancel({
      pointerId: -1,
      liveRect: getValidCachedRect(),
    });
    if (!next) return;
    steerTransform(next, "release");
  };

  const setElementRef = (node: HTMLElement | null) => {
    elementRef.current = node;
  };

  return {
    setElementRef,
    width,
    height,
    willChange,
    isHovered,
    springX,
    springY,
    springScaleX,
    springScaleY,
    springHolding,
    sheenOpacity,
    springPullX,
    springPullY,
    handleMouseEnter,
    handleMouseMove,
    handleMouseLeave,
    handlePointerDown,
    triggerKeyboardPress,
    releaseKeyboardPress,
    shouldSuppressClick: engine.consumeClickSuppression,
  };
}
