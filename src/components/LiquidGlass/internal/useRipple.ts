import { useEffect, useRef, type PointerEvent } from "react";
import {
  animate,
  cancelFrame,
  frame,
  useMotionValue,
  type Process,
} from "motion/react";
import { EASE, SPRING } from "../../../utils/springConfig";
import { ripple as rippleCfg } from "./config";

export function useRipple(enabled: boolean) {
  const rippleX = useMotionValue(0);
  const rippleY = useMotionValue(0);
  const rippleScale = useMotionValue(0);
  const rippleOpacity = useMotionValue(0);
  const disposedRef = useRef(false);
  const readProcessRef = useRef<Process | null>(null);

  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      if (readProcessRef.current) {
        cancelFrame(readProcessRef.current);
        readProcessRef.current = null;
      }
      rippleScale.stop();
      rippleOpacity.stop();
    };
  }, [rippleScale, rippleOpacity]);

  const triggerAt = (x: number, y: number, width: number, height: number) => {
    if (!enabled || disposedRef.current) return;

    rippleX.set(x);
    rippleY.set(y);

    const maxRadius = Math.max(width, height) * rippleCfg.maxRadiusMultiplier;
    const targetScale = maxRadius / 96;

    animate(rippleScale, [0, targetScale], SPRING.glassRipple);

    animate(rippleOpacity, [rippleCfg.initialOpacity, 0], {
      duration: rippleCfg.opacityDuration,
      ease: EASE.out,
    });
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
