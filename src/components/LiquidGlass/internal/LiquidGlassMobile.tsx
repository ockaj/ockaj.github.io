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

  const scale = useMotionValue(1);
  const tapWillChange = useMotionValue<"auto" | "transform">("auto");

  useResizeObserver(enableTapGestures ? elementRef : null, (entry) => {
    const { width: newWidth, height: newHeight } = getEntryDimensions(entry);
    if (newWidth > 0 && newHeight > 0) {
      dimensionsRef.current.width = newWidth;
      dimensionsRef.current.height = newHeight;
    }
  });

  const stopScaleAnimation = () => {
    scale.stop();
  };

  const onStopScaleAnimation = useEffectEvent(stopScaleAnimation);

  useLayoutEffect(() => {
    if (!enableTapGestures) {
      isTappingRef.current = false;
      onStopScaleAnimation();
      scale.set(1);
      tapWillChange.set("auto");
    }
    return () => {
      onStopScaleAnimation();
    };
  }, [enableTapGestures, scale, tapWillChange]);

  const handleTapStart = (event: PointerEvent | MouseEvent | TouchEvent) => {
    const rawTarget = event.target instanceof Element ? event.target : null;
    if (rawTarget?.closest(":disabled, [aria-disabled='true']")) return;
    isTappingRef.current = true;
    tapWillChange.set("transform");
    const tapScale = computeGlassBaseScale(
      dimensionsRef.current.width,
      dimensionsRef.current.height,
      glassFeel.touch.grow,
    );
    animate(scale, tapScale, TAP_PRESS_TRANSITION);
  };

  const handleTapEnd = () => {
    const wasTapping = isTappingRef.current;
    isTappingRef.current = false;
    if (!wasTapping && !scale.isAnimating() && scale.get() === 1) {
      tapWillChange.set("auto");
      return;
    }
    animate(scale, 1, {
      ...TAP_RELEASE_TRANSITION,
      onComplete: () => {
        if (!isTappingRef.current) {
          tapWillChange.set("auto");
        }
      },
    });
  };

  return {
    scale,
    tapWillChange,
    handleTapStart,
    handleTapEnd,
  };
}

function computeMobileTagStyle(
  style: MotionStyle | undefined,
  enableTapGestures: boolean,
  scale: MotionValue<number>,
  tapWillChange: MotionValue<"auto" | "transform">,
): MotionStyle {
  return {
    willChange:
      style?.willChange ?? (enableTapGestures ? tapWillChange : undefined),
    scale: enableTapGestures ? scale : undefined,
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
  handleTapStart: (event: PointerEvent | MouseEvent | TouchEvent) => void,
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
    blur = true,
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
    blur,
    tagStyle: style,
    domProps,
  });

  const ContentTag = isInline ? "span" : "div";
  const Tag = (href ? "a" : as) as ElementType;

  return (
    <Tag ref={ref} {...tagProps}>
      {variant !== "filled" && variant !== "toolbar" ? (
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
    blur = true,
    ref,
    springScale: _springScale,
    ...domProps
  } = props;

  const elementRef = useRef<HTMLElement | null>(null);
  const handleRef = useComposedRefs(elementRef, ref);

  const { scale, tapWillChange, handleTapStart, handleTapEnd } =
    useMobileTapScale(elementRef, enableTapGestures);

  const {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    rippleWillChange,
    onPointerDown: rawHandlePointerDown,
  } = useRipple(rendersRipple);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const rawTarget = e.target instanceof Element ? e.target : null;
    if (rawTarget?.closest(":disabled, [aria-disabled='true']")) return;
    rawHandlePointerDown(e);
  };

  const handleKeyDown = createKeyboardClickHandler(onClick);

  const tagStyle = computeMobileTagStyle(
    style,
    enableTapGestures,
    scale,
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
    blur,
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
      {variant !== "filled" && variant !== "toolbar" ? (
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
