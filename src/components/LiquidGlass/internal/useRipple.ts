import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  cancelFrame,
  frame,
  useMotionValue,
  useSpring,
  type Process,
} from "motion/react";
import { SPRING } from "../../../utils/springConfig";
import { ripple as rippleCfg } from "./config";

const BASE_RIPPLE_RADIUS_PX = 100;
const SETTLED_OPACITY_EPSILON = 0.001;

export type RippleWillChange = "auto" | "transform, opacity";

interface RippleBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function computeRippleProximity(
  clientX: number,
  clientY: number,
  rect: RippleBounds,
  falloffPx: number = rippleCfg.falloffPx,
): number {
  const dx = Math.max(rect.left - clientX, 0, clientX - rect.right);
  const dy = Math.max(rect.top - clientY, 0, clientY - rect.bottom);
  if (dx === 0 && dy === 0) return 1;
  if (falloffPx <= 0) return 0;
  // Gaussian tail: zero slope at the border and a long asymptotic whisper to 0
  const dist = Math.hypot(dx, dy);
  const norm = dist / falloffPx;
  const value = Math.exp(-0.5 * norm * norm);
  return value < 0.004 ? 0 : value;
}

export function useRipple(enabled: boolean) {
  const rippleX = useMotionValue(0);
  const rippleY = useMotionValue(0);
  const rippleScale = useMotionValue(1);
  const rippleOpacity = useSpring(0, SPRING.glassRipple);
  const rippleWillChange = useMotionValue<RippleWillChange>("auto");
  const isPillRef = useRef(false);
  const disposedRef = useRef(false);
  const readProcessRef = useRef<Process | null>(null);
  const cleanupHoldRef = useRef<(() => void) | null>(null);
  const pendingMoveRef = useRef({ clientX: 0, clientY: 0, dirty: false });

  useEffect(() => {
    disposedRef.current = false;

    const resetHold = () => {
      if (readProcessRef.current) {
        cancelFrame(readProcessRef.current);
        readProcessRef.current = null;
      }
      cleanupHoldRef.current?.();
      cleanupHoldRef.current = null;
      rippleOpacity.stop();
      rippleWillChange.set("auto");
    };

    if (!enabled) {
      resetHold();
      rippleOpacity.jump(0);
      return () => {
        disposedRef.current = true;
      };
    }

    const unsubscribeComplete = rippleOpacity.on("animationComplete", () => {
      if (rippleOpacity.get() <= SETTLED_OPACITY_EPSILON) {
        rippleWillChange.set("auto");
      }
    });

    return () => {
      disposedRef.current = true;
      unsubscribeComplete();
      resetHold();
    };
  }, [enabled, rippleOpacity, rippleWillChange]);

  const triggerAt = (x: number, y: number, width: number, height: number) => {
    if (!enabled || disposedRef.current) return;

    const isPill = height <= rippleCfg.pillMaxHeightPx;
    isPillRef.current = isPill;

    rippleX.set(x);
    rippleY.set(isPill ? height * 0.5 : y);

    const radius = Math.max(
      rippleCfg.minRadiusPx,
      Math.max(width, height) * rippleCfg.radiusMultiplier,
    );
    rippleScale.set(radius / BASE_RIPPLE_RADIUS_PX);

    rippleWillChange.set("transform, opacity");
    rippleOpacity.jump(rippleCfg.peakOpacity);
  };

  const moveTo = (x: number, y: number) => {
    if (!enabled || disposedRef.current) return;
    rippleX.set(x);
    if (!isPillRef.current) {
      rippleY.set(y);
    }
  };

  const setProximity = (proximity: number) => {
    if (!enabled || disposedRef.current) return;
    const clamped = Math.max(0, Math.min(1, proximity));
    if (clamped > 0) {
      rippleWillChange.set("transform, opacity");
    }
    rippleOpacity.set(rippleCfg.peakOpacity * clamped);
  };

  const release = () => {
    if (disposedRef.current) return;
    rippleOpacity.set(0);
    if (
      !rippleOpacity.isAnimating() &&
      rippleOpacity.get() <= SETTLED_OPACITY_EPSILON
    ) {
      rippleWillChange.set("auto");
    }
  };

  const reset = () => {
    if (readProcessRef.current) {
      cancelFrame(readProcessRef.current);
      readProcessRef.current = null;
    }
    cleanupHoldRef.current?.();
    cleanupHoldRef.current = null;
    rippleOpacity.stop();
    rippleOpacity.jump(0);
    rippleWillChange.set("auto");
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || e.button !== 0 || e.isPrimary === false) return;

    const target = e.currentTarget;
    const { pointerId, clientX, clientY } = e;

    cleanupHoldRef.current?.();
    cleanupHoldRef.current = null;

    if (readProcessRef.current) {
      cancelFrame(readProcessRef.current);
      readProcessRef.current = null;
    }

    let activeRect: DOMRect | null = null;
    let releasedBeforeRead = false;
    let moveProcess: Process | null = null;
    const pendingMove = pendingMoveRef.current;
    pendingMove.dirty = false;

    const detachHold = () => {
      pendingMove.dirty = false;
      if (moveProcess) {
        cancelFrame(moveProcess);
        moveProcess = null;
      }
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
      window.removeEventListener("blur", onWindowPointerEnd);
      cleanupHoldRef.current = null;
    };

    const onWindowPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId || !activeRect) return;
      pendingMove.clientX = moveEvent.clientX;
      pendingMove.clientY = moveEvent.clientY;
      pendingMove.dirty = true;
      if (moveProcess) return;
      // Run in `frame.read` right before `frame.update` integrates `useSpring`
      // so pointer updates take effect on the same frame with zero extra latency.
      moveProcess = frame.read(() => {
        moveProcess = null;
        if (disposedRef.current || !pendingMove.dirty || !activeRect) return;
        pendingMove.dirty = false;
        const proximity = computeRippleProximity(
          pendingMove.clientX,
          pendingMove.clientY,
          activeRect,
        );
        if (proximity > 0) {
          moveTo(
            pendingMove.clientX - activeRect.left,
            pendingMove.clientY - activeRect.top,
          );
        }
        setProximity(proximity);
      });
    };

    const onWindowPointerEnd = (endEvent?: Event) => {
      const pointerEvent =
        endEvent && "pointerId" in endEvent
          ? (endEvent as PointerEvent)
          : undefined;
      if (pointerEvent && pointerEvent.pointerId !== pointerId) return;
      releasedBeforeRead = true;
      detachHold();
      release();
    };

    cleanupHoldRef.current = detachHold;
    window.addEventListener("pointermove", onWindowPointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    window.addEventListener("blur", onWindowPointerEnd);

    readProcessRef.current = frame.read(() => {
      readProcessRef.current = null;
      if (disposedRef.current || !target) return;
      const rect = target.getBoundingClientRect();
      activeRect = rect;
      triggerAt(
        clientX - rect.left,
        clientY - rect.top,
        rect.width,
        rect.height,
      );
      if (releasedBeforeRead) {
        release();
      }
    });
  };

  return {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    rippleWillChange,
    onPointerDown: handlePointerDown,
    triggerAt,
    moveTo,
    setProximity,
    release,
    reset,
  };
}
