import {
  useRef,
  useLayoutEffect,
  useEffectEvent,
  type ElementType,
} from "react";
import {
  animate,
  m,
  useComposedRefs,
  useMotionValue,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import { usePrefersReducedMotion } from "../../../hooks/useMediaQuery";
import { useResizeObserver } from "../../../hooks/useResizeObserver";

import Ripple from "./Ripple";
import { useRipple } from "./useRipple";
import {
  type InternalInteractiveGlassPropsWithRef,
  DEFAULT_STYLE,
} from "./types";
import { glassFeel } from "./config";
import {
  TAP_PRESS_TRANSITION,
  TAP_RELEASE_TRANSITION,
  SEMANTIC_CONTAINERS,
  createKeyboardClickHandler,
  TAG_MAP,
  resolveGlassSurfaceProps,
  getEntryDimensions,
  computeGlassBaseScale,
} from "./liquidGlassUtils";
import { InnerBorderOverlay } from "./LiquidGlassOverlays";

type LiquidGlassMobileProps = Omit<
  InternalInteractiveGlassPropsWithRef,
  "magnetic" | "magneticStrength"
>;

function useMobileTapScale(
  elementRef: React.RefObject<HTMLElement | null>,
  enableTapGestures: boolean,
) {
  const dimensionsRef = useRef({ width: 120, height: 36 });
  const isTappingRef = useRef(false);

  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);
  const tapWillChange = useMotionValue<"auto" | "transform">("auto");

  useResizeObserver(enableTapGestures ? elementRef : null, (entry) => {
    const { width: newWidth, height: newHeight } = getEntryDimensions(entry);
    if (newWidth > 0 && newHeight > 0) {
      dimensionsRef.current.width = newWidth;
      dimensionsRef.current.height = newHeight;
    }
  });

  const stopScaleAnimations = () => {
    scaleX.stop();
    scaleY.stop();
  };

  const onStopScaleAnimations = useEffectEvent(stopScaleAnimations);

  useLayoutEffect(() => {
    if (!enableTapGestures) {
      isTappingRef.current = false;
      onStopScaleAnimations();
      scaleX.set(1);
      scaleY.set(1);
      tapWillChange.set("auto");
    }
    return () => {
      onStopScaleAnimations();
    };
  }, [enableTapGestures, scaleX, scaleY, tapWillChange]);

  const handleTapStart = () => {
    isTappingRef.current = true;
    tapWillChange.set("transform");
    const tapScale = computeGlassBaseScale(
      dimensionsRef.current.width,
      dimensionsRef.current.height,
      glassFeel.touch.grow,
    );
    animate(scaleX, tapScale, TAP_PRESS_TRANSITION.scaleX);
    animate(scaleY, tapScale, TAP_PRESS_TRANSITION.scaleY);
  };

  const handleTapEnd = () => {
    isTappingRef.current = false;
    animate(scaleX, 1, {
      ...TAP_RELEASE_TRANSITION.scaleX,
      onComplete: () => {
        if (!isTappingRef.current) {
          tapWillChange.set("auto");
        }
      },
    });
    animate(scaleY, 1, TAP_RELEASE_TRANSITION.scaleY);
  };

  return {
    scaleX,
    scaleY,
    tapWillChange,
    handleTapStart,
    handleTapEnd,
  };
}

function computeMobileTagStyle(
  style: MotionStyle | undefined,
  enableTapGestures: boolean,
  scaleX: MotionValue<number>,
  scaleY: MotionValue<number>,
  tapWillChange: MotionValue<"auto" | "transform">,
): MotionStyle {
  return {
    willChange:
      style?.willChange ?? (enableTapGestures ? tapWillChange : undefined),
    scaleX: enableTapGestures ? scaleX : undefined,
    scaleY: enableTapGestures ? scaleY : undefined,
    ...style,
  };
}

function resolveMobileGestureFlags(
  as: NonNullable<LiquidGlassMobileProps["as"]>,
  springScale: boolean,
  isMotionReduced: boolean,
  disabled: unknown,
  ariaDisabled: unknown,
) {
  const effectiveSpringScale = springScale && !isMotionReduced;
  const isDisabled = Boolean(
    disabled || ariaDisabled === true || ariaDisabled === "true",
  );
  return {
    enableTapGestures:
      effectiveSpringScale && !isDisabled && !SEMANTIC_CONTAINERS.has(as),
    rendersRipple: effectiveSpringScale && !isDisabled,
  };
}

function buildMobileAnimationProps(
  enableTapGestures: boolean,
  rendersRipple: boolean,
  handleTapStart: () => void,
  handleTapEnd: () => void,
  handlePointerDown: (e: React.PointerEvent<HTMLElement>) => void,
) {
  if (!enableTapGestures) {
    return rendersRipple ? { onPointerDown: handlePointerDown } : {};
  }
  return {
    onTapStart: handleTapStart,
    onTap: handleTapEnd,
    onTapCancel: handleTapEnd,
    onPointerDown: rendersRipple ? handlePointerDown : undefined,
  };
}

function LiquidGlassMobileStatic(props: Readonly<LiquidGlassMobileProps>) {
  const {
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
    ...domProps
  } = props;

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
    tagStyle: style,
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

function LiquidGlassMobileInteractive({
  props,
  enableTapGestures,
  rendersRipple,
}: Readonly<{
  props: Readonly<LiquidGlassMobileProps>;
  enableTapGestures: boolean;
  rendersRipple: boolean;
}>) {
  const {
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
    ...domProps
  } = props;

  const elementRef = useRef<HTMLElement | null>(null);
  const handleRef = useComposedRefs(elementRef, ref);

  const { scaleX, scaleY, tapWillChange, handleTapStart, handleTapEnd } =
    useMobileTapScale(elementRef, enableTapGestures);

  const {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    rippleWillChange,
    onPointerDown: handlePointerDown,
  } = useRipple(rendersRipple);

  const handleKeyDown = createKeyboardClickHandler(onClick);

  const tagStyle = computeMobileTagStyle(
    style,
    enableTapGestures,
    scaleX,
    scaleY,
    tapWillChange,
  );

  const sharedAnimationProps = buildMobileAnimationProps(
    enableTapGestures,
    rendersRipple,
    handleTapStart,
    handleTapEnd,
    handlePointerDown,
  );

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
    tagStyle,
    animationProps: sharedAnimationProps,
    domProps,
  });

  const ContentTag = isInline ? "span" : "div";
  const Tag = href ? m.a : (TAG_MAP[as] ?? m.div);

  return (
    <Tag ref={handleRef} {...tagProps}>
      {rendersRipple ? (
        <Ripple
          rippleX={rippleX}
          rippleY={rippleY}
          rippleScale={rippleScale}
          rippleOpacity={rippleOpacity}
          rippleWillChange={rippleWillChange}
        />
      ) : null}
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

export default function LiquidGlassMobile(
  props: Readonly<LiquidGlassMobileProps>,
) {
  const {
    as = "div",
    springScale = false,
    disabled,
    "aria-disabled": ariaDisabled,
  } = props;
  const isMotionReduced = usePrefersReducedMotion();
  const { enableTapGestures, rendersRipple } = resolveMobileGestureFlags(
    as,
    springScale,
    isMotionReduced,
    disabled,
    ariaDisabled,
  );

  if (!enableTapGestures && !rendersRipple) {
    return <LiquidGlassMobileStatic {...props} />;
  }

  return (
    <LiquidGlassMobileInteractive
      props={props}
      enableTapGestures={enableTapGestures}
      rendersRipple={rendersRipple}
    />
  );
}

LiquidGlassMobile.displayName = "LiquidGlassMobile";
