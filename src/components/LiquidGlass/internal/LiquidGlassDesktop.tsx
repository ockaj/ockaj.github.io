import { useState, type CSSProperties, type ElementType } from "react";
import {
  m,
  useComposedRefs,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import { usePrefersReducedMotion } from "../../../hooks/useMediaQuery";

import Ripple from "./Ripple";
import { computeRippleProximity, useRipple } from "./useRipple";
import { useLiquidGlassPhysics } from "./useLiquidGlassPhysics";
import {
  type InternalInteractiveGlassPropsWithRef,
  DEFAULT_STYLE,
} from "./types";
import {
  createKeyboardClickHandler,
  TAG_MAP,
  resolveGlassSurfaceProps,
} from "./liquidGlassUtils";
import {
  InnerBorderOverlay,
  DesktopEffectsOverlay,
} from "./LiquidGlassOverlays";

function computeTagStyle(
  style: MotionStyle | CSSProperties | undefined,
  effectiveMagnetic: boolean,
  effectiveSpringScale: boolean,
  willChange: MotionValue<"transform" | "auto">,
  springPullX: MotionValue<number>,
  springPullY: MotionValue<number>,
  springScaleX: MotionValue<number>,
  springScaleY: MotionValue<number>,
): MotionStyle {
  const hasTransform = effectiveMagnetic || effectiveSpringScale;
  return {
    willChange: style?.willChange ?? (hasTransform ? willChange : undefined),
    x: effectiveMagnetic ? springPullX : undefined,
    y: effectiveMagnetic ? springPullY : undefined,
    scaleX: effectiveSpringScale ? springScaleX : undefined,
    scaleY: effectiveSpringScale ? springScaleY : undefined,
    ...style,
  };
}

function LiquidGlassDesktopReduced({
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
  roundedClass = "rounded-full",
  variant,
  tint,
  ref,
  springScale: _springScale,
  magnetic: _magnetic,
  magneticStrength: _magneticStrength,
  ...domProps
}: Readonly<InternalInteractiveGlassPropsWithRef>) {
  const [isHovered, setIsHovered] = useState(false);
  const handleKeyDown = createKeyboardClickHandler(onClick);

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
    onClick,
    onKeyDown: handleKeyDown,
    className,
    innerClassName,
    roundedClass,
    variant,
    tint,
    isHovered,
    tagStyle: style,
    animationProps: {
      onMouseEnter: () => setIsHovered(true),
      onMouseLeave: () => setIsHovered(false),
    },
    domProps,
  });

  const ContentTag = isInline ? "span" : "div";
  const Tag = (href ? "a" : as) as ElementType;

  return (
    <Tag ref={ref} {...tagProps}>
      {variant !== "filled" ? (
        <InnerBorderOverlay
          borderActiveClasses={borderActiveClasses}
          roundedClass={roundedClass}
          style={innerGlassStyle}
        />
      ) : null}
      <ContentTag className={contentClasses}>{children}</ContentTag>
    </Tag>
  );
}

function LiquidGlassDesktopInteractive({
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
  const effectiveMagnetic = magnetic;
  const effectiveSpringScale = springScale;

  const rendersRipple = effectiveSpringScale;
  const {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    rippleWillChange,
    triggerAt,
    moveTo,
    setProximity,
    release,
  } = useRipple(rendersRipple);

  const physics = useLiquidGlassPhysics({
    effectiveMagnetic,
    effectiveSpringScale,
    magneticStrength,
    enableSheen: true,
    onPointerDownRect: rendersRipple
      ? (rect, clientX, clientY) => {
          triggerAt(
            clientX - rect.left,
            clientY - rect.top,
            rect.width,
            rect.height,
          );
        }
      : undefined,
    onPointerMoveRect: rendersRipple
      ? (rect, clientX, clientY) => {
          const proximity = computeRippleProximity(clientX, clientY, rect);
          if (proximity > 0) {
            moveTo(clientX - rect.left, clientY - rect.top);
          }
          setProximity(proximity);
        }
      : undefined,
    onPointerEnd: rendersRipple ? release : undefined,
  });

  const {
    setElementRef,
    handlePointerDown,
    handleMouseEnter,
    handleMouseMove,
    handleMouseLeave,
    shouldSuppressClick,
  } = physics;

  const handleRef = useComposedRefs(setElementRef, ref);

  const handleKeyDown = createKeyboardClickHandler(onClick);

  const tagStyle = computeTagStyle(
    style,
    effectiveMagnetic,
    effectiveSpringScale,
    physics.willChange,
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
      onClick(e);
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

  return (
    <Tag ref={handleRef} onClickCapture={handleClickCapture} {...tagProps}>
      {rendersRipple ? (
        <Ripple
          rippleX={rippleX}
          rippleY={rippleY}
          rippleScale={rippleScale}
          rippleOpacity={rippleOpacity}
          rippleWillChange={rippleWillChange}
        />
      ) : null}
      <DesktopEffectsOverlay
        roundedClass={roundedClass}
        springX={physics.springX}
        springY={physics.springY}
        springHolding={physics.springHolding}
        width={physics.width}
        height={physics.height}
        opacity={physics.sheenOpacity}
      />
      {variant !== "filled" ? (
        <InnerBorderOverlay
          borderActiveClasses={borderActiveClasses}
          roundedClass={roundedClass}
          style={innerGlassStyle}
        />
      ) : null}
      <ContentTag className={contentClasses}>{children}</ContentTag>
    </Tag>
  );
}

export default function LiquidGlassDesktop(
  props: Readonly<InternalInteractiveGlassPropsWithRef>,
) {
  const prefersReducedMotion = usePrefersReducedMotion();
  if (prefersReducedMotion) {
    return <LiquidGlassDesktopReduced {...props} />;
  }
  return <LiquidGlassDesktopInteractive {...props} />;
}

LiquidGlassDesktop.displayName = "LiquidGlassDesktop";
