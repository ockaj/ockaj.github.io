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
      className="pointer-events-none absolute z-10 size-24 rounded-full bg-white mix-blend-screen blur-subtle"
      style={
        rippleScaleX && rippleScaleY
          ? {
              left: rippleX,
              top: rippleY,
              scaleX: rippleScaleX,
              scaleY: rippleScaleY,
              x: "-50%",
              y: "-50%",
              opacity: rippleOpacity,
            }
          : {
              left: rippleX,
              top: rippleY,
              scale: rippleScale,
              x: "-50%",
              y: "-50%",
              opacity: rippleOpacity,
            }
      }
    />
  );
}

Ripple.displayName = "Ripple";

export default Ripple;
