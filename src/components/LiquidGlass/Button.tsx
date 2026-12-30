import { useIsMobile } from "../../hooks/useMediaQuery";
import LiquidGlassMobile from "./internal/LiquidGlassMobile";
import LiquidGlassDesktop from "./internal/LiquidGlassDesktop";
import { type GlassButtonPropsWithRef } from "./internal/types";

function resolveButtonProps({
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
}: Readonly<Omit<GlassButtonPropsWithRef, "ref">>) {
  const isLink = Boolean(href);
  const isDisabledLink = isLink && Boolean(disabled);
  const isToolbar = variant === "toolbar";
  const resolvedMagnetic = disabled ? false : (magnetic ?? !isToolbar);
  const defaultSpringScale = isToolbar ? false : !disabled;

  return {
    resolvedMagnetic,
    magneticStrength,
    sharedProps: {
      ...(isToolbar ? { "data-toolbar-item": "" } : undefined),
      ...props,
      as: isLink ? ("a" as const) : ("button" as const),
      href: isDisabledLink ? undefined : href,
      disabled: isLink ? undefined : disabled,
      role: isDisabledLink ? "link" : role,
      "aria-disabled": isDisabledLink ? ("true" as const) : ariaDisabled,
      tabIndex: isDisabledLink ? -1 : tabIndex,
      onClick: isDisabledLink ? undefined : onClick,
      springScale: springScale ?? defaultSpringScale,
      blur: isToolbar ? false : props.blur,
      variant,
    },
  };
}

/**
 * Tactile glass button and anchor primitive with physical spring feedback.
 */
export function LiquidGlassButton({
  ref,
  ...rest
}: Readonly<GlassButtonPropsWithRef>) {
  const isMobile = useIsMobile();
  const { resolvedMagnetic, magneticStrength, sharedProps } =
    resolveButtonProps(rest);

  if (isMobile) {
    return <LiquidGlassMobile ref={ref} {...sharedProps} />;
  }

  return (
    <LiquidGlassDesktop
      ref={ref}
      magnetic={resolvedMagnetic}
      magneticStrength={magneticStrength}
      {...sharedProps}
    />
  );
}

LiquidGlassButton.displayName = "LiquidGlassButton";
