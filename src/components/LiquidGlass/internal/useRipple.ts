import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  animate,
  cancelFrame,
  frame,
  useMotionValue,
  type Process,
} from "motion/react";
import { SPRING } from "../../../utils/springConfig";
import { ripple as rippleCfg } from "./config";

const BASE_RIPPLE_RADIUS_PX = 60;

export function useRipple(enabled: boolean) {
  const rippleX = useMotionValue(0);
  const rippleY = useMotionValue(0);
  const rippleScale = useMotionValue(1);
  const rippleOpacity = useMotionValue(0);
  const isPillRef = useRef(false);
  const disposedRef = useRef(false);
  const readProcessRef = useRef<Process | null>(null);
  const cleanupHoldRef = useRef<(() => void) | null>(null);
  const pendingMoveRef = useRef({ clientX: 0, clientY: 0, dirty: false });

  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      if (readProcessRef.current) {
        cancelFrame(readProcessRef.current);
        readProcessRef.current = null;
      }
      cleanupHoldRef.current?.();
      cleanupHoldRef.current = null;
      rippleOpacity.stop();
    };
  }, [rippleOpacity]);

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

    rippleOpacity.stop();
    rippleOpacity.set(rippleCfg.peakOpacity);
  };

  const moveTo = (x: number, y: number) => {
    if (!enabled || disposedRef.current) return;
    rippleX.set(x);
    if (!isPillRef.current) {
      rippleY.set(y);
    }
  };

  const release = () => {
    if (disposedRef.current) return;
    animate(rippleOpacity, 0, SPRING.glassRippleRelease);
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
      moveProcess = frame.update(() => {
        moveProcess = null;
        if (disposedRef.current || !pendingMove.dirty || !activeRect) return;
        pendingMove.dirty = false;
        moveTo(
          pendingMove.clientX - activeRect.left,
          pendingMove.clientY - activeRect.top,
        );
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
    onPointerDown: handlePointerDown,
    triggerAt,
    moveTo,
    release,
  };
}
