import { useEffect, useRef, type PointerEvent } from "react";
import {
  animate,
  cancelFrame,
  frame,
  useMotionValue,
  useTransform,
  type Process,
} from "motion/react";
import { SPRING } from "../../../utils/springConfig";
import { ripple as rippleCfg } from "./config";

export function useRipple(enabled: boolean) {
  const rippleX = useMotionValue(0);
  const rippleY = useMotionValue(0);
  const rippleProgress = useMotionValue(1);
  const targetScaleRef = useRef(0);
  const disposedRef = useRef(false);
  const readProcessRef = useRef<Process | null>(null);

  const rippleScale = useTransform(
    () => rippleProgress.get() * targetScaleRef.current,
  );
  const rippleOpacity = useTransform(
    rippleProgress,
    [0, 0.06, 0.7, 1],
    [0, rippleCfg.initialOpacity, rippleCfg.initialOpacity * 0.35, 0],
  );

  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      if (readProcessRef.current) {
        cancelFrame(readProcessRef.current);
        readProcessRef.current = null;
      }
      rippleProgress.stop();
    };
  }, [rippleProgress]);

  const triggerAt = (x: number, y: number, width: number, height: number) => {
    if (!enabled || disposedRef.current) return;

    rippleX.set(x);
    rippleY.set(y);

    const maxRadius = Math.max(width, height) * rippleCfg.maxRadiusMultiplier;
    targetScaleRef.current = maxRadius / 96;

    rippleProgress.jump(0);
    animate(rippleProgress, 1, SPRING.glassRipple);
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!enabled || e.button !== 0 || e.isPrimary === false) return;

    const target = e.currentTarget;
    const { clientX, clientY } = e;
    if (readProcessRef.current) {
      cancelFrame(readProcessRef.current);
    }
    readProcessRef.current = frame.read(() => {
      readProcessRef.current = null;
      if (disposedRef.current || !target) return;
      const rect = target.getBoundingClientRect();
      triggerAt(
        clientX - rect.left,
        clientY - rect.top,
        rect.width,
        rect.height,
      );
    });
  };

  return {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    onPointerDown: handlePointerDown,
    triggerAt,
  };
}
