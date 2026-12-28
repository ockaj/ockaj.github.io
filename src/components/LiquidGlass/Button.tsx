import { useIsMobile } from "../../hooks/useMediaQuery";
import LiquidGlassMobile from "./internal/LiquidGlassMobile";
import LiquidGlassDesktop from "./internal/LiquidGlassDesktop";
import { type GlassButtonPropsWithRef } from "./internal/types";

/**
 * Tactile glass button and anchor primitive with physical spring feedback.
 */
export function LiquidGlassButton({
  ref,
  href,
  springScale,
  disabled,
  onClick,
  role,
  tabIndex,
  "aria-disabled": ariaDisabled,
  variant = "glass",
  magnetic,
  magneticStrength = 0.02,
  ...props
}: Readonly<GlassButtonPropsWithRef>) {
  const isMobile = useIsMobile();
  const isLink = Boolean(href);
  const isDisabledLink = isLink && Boolean(disabled);
  const elementTag: "a" | "button" = isLink ? "a" : "button";
  const isToolbar = variant === "toolbar";
  const resolvedMagnetic = magnetic ?? !isToolbar;
  const sharedProps = {
    ...props,
    as: elementTag,
    href: isDisabledLink ? undefined : href,
    disabled: isLink ? undefined : disabled,
    role: isDisabledLink ? "link" : role,
    "aria-disabled": isDisabledLink ? ("true" as const) : ariaDisabled,
    tabIndex: isDisabledLink ? -1 : tabIndex,
    onClick: isDisabledLink ? undefined : onClick,
    springScale: springScale ?? !disabled,
    blur: isToolbar ? false : props.blur,
    variant,
  };

  if (isMobile) {
    return <LiquidGlassMobile ref={ref} {...sharedProps} />;
  }

  return (
    <LiquidGlassDesktop
      ref={ref}
      magnetic={disabled ? false : resolvedMagnetic}
      magneticStrength={magneticStrength}
      {...sharedProps}
    />
  );
}

LiquidGlassButton.displayName = "LiquidGlassButton";
