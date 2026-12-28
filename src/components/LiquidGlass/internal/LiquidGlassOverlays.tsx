import { type CSSProperties } from "react";
import { m, useTransform, type MotionValue } from "motion/react";
import { cn } from "cn";
import { computeReactiveSheenBoxShadow } from "./liquidGlassUtils";

export function InnerBorderOverlay({
  borderActiveClasses,
  roundedClass,
  style,
}: Readonly<{
  borderActiveClasses: string;
  roundedClass: string;
  style: CSSProperties;
}>) {
  return (
    <>
      <span
        className={cn(
          "pointer-events-none absolute inset-0 z-0 transition-surface duration-300 ease-out",
          borderActiveClasses,
          roundedClass,
        )}
      />
      <span
        data-no-skeleton=""
        className={cn(
          "liquid-glass-vertical-rim pointer-events-none absolute inset-0 z-0 transition-surface duration-300 ease-out",
          roundedClass,
        )}
        style={style}
      />
    </>
  );
}

export function DesktopEffectsOverlay({
  roundedClass,
  springX,
  springY,
  springHolding,
  width,
  height,
  opacity,
}: Readonly<{
  roundedClass: string;
  springX: MotionValue<number>;
  springY: MotionValue<number>;
  springHolding: MotionValue<number>;
  width: MotionValue<number>;
  height: MotionValue<number>;
  opacity: MotionValue<number>;
}>) {
  const boxShadow = useTransform(() => {
    const o = opacity.get();
    const x = springX.get();
    const y = springY.get();
    const h = springHolding.get();
    const w = width.get();
    const ht = height.get();
    if (o < 0.005) return "none";
    return computeReactiveSheenBoxShadow(x, y, h, w, ht);
  });

  return (
    <m.span
      data-no-skeleton=""
      className={cn(
        "liquid-glass-vertical-rim liquid-glass-specular-bevel pointer-events-none absolute inset-0 z-0 contain-paint",
        roundedClass,
      )}
      style={{
        opacity,
        boxShadow,
      }}
      aria-hidden="true"
    />
  );
}
