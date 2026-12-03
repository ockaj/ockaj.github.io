import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  m,
  useComposedRefs,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import { usePrefersReducedMotion } from "../../../hooks/useMediaQuery";

import Ripple from "./Ripple";
import { useRipple } from "./useRipple";
import { useLiquidGlassPhysics } from "./useLiquidGlassPhysics";
import {
  type InternalInteractiveGlassPropsWithRef,
  DEFAULT_STYLE,
} from "./types";
import {
  createKeyboardClickHandler,
  TAG_MAP,
  resolveGlassSurfaceProps,
  computeReactiveSheenBoxShadow,
} from "./liquidGlassUtils";
import {
  InnerBorderOverlay,
  DesktopEffectsOverlay,
} from "./LiquidGlassOverlays";

interface MotionFlagOptions {
  magnetic: boolean;
  springScale: boolean;
}

function getEffectiveMotionFlags(
  prefersReducedMotion: boolean | null,
  options: MotionFlagOptions,
) {
  const isReduced = Boolean(prefersReducedMotion);
  return {
    isMotionReduced: isReduced,
    effectiveMagnetic: options.magnetic && !isReduced,
    effectiveSpringScale: options.springScale && !isReduced,
  };
}

function computeTagStyle(
  style: MotionStyle | CSSProperties | undefined,
  effectiveMagnetic: boolean,
  effectiveSpringScale: boolean,
  isActive: boolean,
  springPullX: MotionValue<number>,
  springPullY: MotionValue<number>,
  springScaleX: MotionValue<number>,
  springScaleY: MotionValue<number>,
): MotionStyle {
  const hasTransform = effectiveMagnetic || effectiveSpringScale;
  const activeWillChange = isActive ? "transform" : "auto";
  const resolvedWillChange = hasTransform ? activeWillChange : undefined;
  return {
    WebkitBackfaceVisibility: hasTransform ? "hidden" : undefined,
    backfaceVisibility: hasTransform ? "hidden" : undefined,
    willChange: style?.willChange ?? resolvedWillChange,
    x: effectiveMagnetic ? springPullX : undefined,
    y: effectiveMagnetic ? springPullY : undefined,
    scaleX: effectiveSpringScale ? springScaleX : undefined,
    scaleY: effectiveSpringScale ? springScaleY : undefined,
    ...style,
  };
}

export default function LiquidGlassDesktop({
  children,
  as = "div",
  href,
  download,
  target,
  rel,
  ariaLabel,
  onClick,
  className = "",
  innerClassName = "",
  style = DEFAULT_STYLE,
  springScale = false,
  roundedClass = "rounded-full",
  variant,
  tint,
  magnetic = false,
  magneticStrength = 0.02,
  ref,
  ...domProps
}: Readonly<InternalInteractiveGlassPropsWithRef>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const { isMotionReduced, effectiveMagnetic, effectiveSpringScale } =
    getEffectiveMotionFlags(prefersReducedMotion, {
      magnetic,
      springScale,
    });

  const physics = useLiquidGlassPhysics({
    effectiveMagnetic,
    effectiveSpringScale,
    magneticStrength,
  });

  const {
    setElementRef,
    handlePointerDown: physicsHandlePointerDown,
    handleMouseEnter,
    handleMouseMove,
    handleMouseLeave,
    shouldSuppressClick,
  } = physics;

  const handleRef = useComposedRefs(setElementRef, ref);

  const rendersRipple = effectiveSpringScale;
  const {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    onPointerDown: handleRipplePointerDown,
  } = useRipple(rendersRipple);

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    handleRipplePointerDown(e);
    physicsHandlePointerDown(e);
  };

  const handleKeyDown = createKeyboardClickHandler(onClick);

  const isPhysicsActive = physics.isHovered || physics.isHolding;

  const tagStyle = computeTagStyle(
    style,
    effectiveMagnetic,
    effectiveSpringScale,
    isPhysicsActive,
    physics.springPullX,
    physics.springPullY,
    physics.springScaleX,
    physics.springScaleY,
  );

  const sharedAnimationProps = {
    onMouseEnter: handleMouseEnter,
    onMouseMove: handleMouseMove,
    onMouseLeave: handleMouseLeave,
    onPointerDown: handlePointerDown,
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || shouldSuppressClick()) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (typeof onClick === "function") {
      (onClick as (event: React.MouseEvent<HTMLElement>) => void)(e);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (shouldSuppressClick()) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const {
    isInline,
    tagProps,
    contentClasses,
    borderActiveClasses,
    innerGlassStyle,
  } = resolveGlassSurfaceProps({
    as,
    href,
    download,
    target,
    rel,
    ariaLabel,
    onClick: href || onClick ? handleClick : undefined,
    onKeyDown: handleKeyDown,
    className,
    innerClassName,
    roundedClass,
    variant,
    tint,
    isHovered: physics.isHovered,
    tagStyle,
    animationProps: sharedAnimationProps,
    domProps,
  });

  const ContentTag = isInline ? "span" : "div";
  const Tag = href ? m.a : (TAG_MAP[as] ?? m.div);
  const rendersFullEffects = !isMotionReduced;

  const reactiveBoxShadow = useTransform(() =>
    computeReactiveSheenBoxShadow(
      physics.springX.get(),
      physics.springY.get(),
      physics.springHolding.get(),
      physics.width.get(),
      physics.height.get(),
    ),
  );

  return (
    <Tag ref={handleRef} onClickCapture={handleClickCapture} {...tagProps}>
      {rendersFullEffects ? (
        <DesktopEffectsOverlay
          roundedClass={roundedClass}
          boxShadow={reactiveBoxShadow}
          opacity={physics.sheenOpacity}
        />
      ) : null}
      {variant !== "filled" ? (
        <InnerBorderOverlay
          borderActiveClasses={borderActiveClasses}
          roundedClass={roundedClass}
          style={innerGlassStyle}
        />
      ) : null}
      {rendersRipple ? (
        <Ripple
          rippleX={rippleX}
          rippleY={rippleY}
          rippleScale={rippleScale}
          rippleOpacity={rippleOpacity}
        />
      ) : null}
      <ContentTag className={contentClasses}>{children}</ContentTag>
    </Tag>
  );
}

LiquidGlassDesktop.displayName = "LiquidGlassDesktop";
