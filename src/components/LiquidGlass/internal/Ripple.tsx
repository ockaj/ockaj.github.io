import { m, type MotionValue } from "motion/react";
import type { RippleWillChange } from "./useRipple";

interface RippleProps {
  rippleX: MotionValue<number>;
  rippleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
  rippleWillChange?: MotionValue<RippleWillChange>;
  rippleScaleX?: MotionValue<number>;
  rippleScaleY?: MotionValue<number>;
}

function Ripple({
  rippleX,
  rippleY,
  rippleScale,
  rippleOpacity,
  rippleWillChange,
  rippleScaleX,
  rippleScaleY,
}: Readonly<RippleProps>) {
  return (
    <m.span
      aria-hidden="true"
      className="liquid-glass-ripple-gradient pointer-events-none absolute top-0 left-0 z-0 -mt-25 -ml-25 size-50 rounded-full"
      style={
        rippleScaleX && rippleScaleY
          ? {
              x: rippleX,
              y: rippleY,
              scaleX: rippleScaleX,
              scaleY: rippleScaleY,
              opacity: rippleOpacity,
              willChange: rippleWillChange,
            }
          : {
              x: rippleX,
              y: rippleY,
              scale: rippleScale,
              opacity: rippleOpacity,
              willChange: rippleWillChange,
            }
      }
    />
  );
}

Ripple.displayName = "Ripple";

export default Ripple;
