import { useIsMobile } from "../../hooks/useMediaQuery";
import LiquidGlassMobile from "./internal/LiquidGlassMobile";
import LiquidGlassDesktop from "./internal/LiquidGlassDesktop";
import { type InteractiveGlassPropsWithRef } from "./internal/types";

/**
 * Dynamic glass surface with desktop physics and mobile touch support.
 */
export function InteractiveGlass({
  ref,
  magnetic,
  magneticStrength,
  ...props
}: Readonly<InteractiveGlassPropsWithRef>) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return <LiquidGlassMobile ref={ref} {...props} />;
  }
  return (
    <LiquidGlassDesktop
      ref={ref}
      magnetic={magnetic}
      magneticStrength={magneticStrength}
      {...props}
    />
  );
}

InteractiveGlass.displayName = "InteractiveGlass";
