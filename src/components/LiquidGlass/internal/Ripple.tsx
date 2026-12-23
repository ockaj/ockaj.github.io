import { m, type MotionValue } from "motion/react";

interface RippleProps {
  rippleX: MotionValue<number>;
  rippleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
  rippleScaleX?: MotionValue<number>;
  rippleScaleY?: MotionValue<number>;
}

function Ripple({
  rippleX,
  rippleY,
  rippleScale,
  rippleOpacity,
  rippleScaleX,
  rippleScaleY,
}: Readonly<RippleProps>) {
  return (
    <m.span
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-10 -mt-12 -ml-12 size-24 rounded-full bg-white mix-blend-screen blur-subtle"
      style={
        rippleScaleX && rippleScaleY
          ? {
              x: rippleX,
              y: rippleY,
              scaleX: rippleScaleX,
              scaleY: rippleScaleY,
              opacity: rippleOpacity,
            }
          : {
              x: rippleX,
              y: rippleY,
              scale: rippleScale,
              opacity: rippleOpacity,
            }
      }
    />
  );
}

Ripple.displayName = "Ripple";

export default Ripple;
