import { useRef, useLayoutEffect, useEffectEvent } from "react";
import {
  animate,
  m,
  useComposedRefs,
  useMotionValue,
  type AnimationPlaybackControlsWithThen,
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
  const animationsRef = useRef<{
    x: AnimationPlaybackControlsWithThen | null;
    y: AnimationPlaybackControlsWithThen | null;
  }>({ x: null, y: null });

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
    animationsRef.current.x?.stop();
    animationsRef.current.y?.stop();
    animationsRef.current.x = null;
    animationsRef.current.y = null;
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
    stopScaleAnimations();
    const tapScale = computeGlassBaseScale(
      dimensionsRef.current.width,
      dimensionsRef.current.height,
      glassFeel.touch.grow,
    );
    animationsRef.current.x = animate(
      scaleX,
      tapScale,
      TAP_PRESS_TRANSITION.scaleX,
    );
    animationsRef.current.y = animate(
      scaleY,
      tapScale,
      TAP_PRESS_TRANSITION.scaleY,
    );
  };

  const handleTapEnd = () => {
    isTappingRef.current = false;
    stopScaleAnimations();
    animationsRef.current.x = animate(scaleX, 1, {
      ...TAP_RELEASE_TRANSITION.scaleX,
      onComplete: () => {
        if (!isTappingRef.current) {
          tapWillChange.set("auto");
        }
      },
    });
    animationsRef.current.y = animate(scaleY, 1, TAP_RELEASE_TRANSITION.scaleY);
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
    WebkitBackfaceVisibility: enableTapGestures ? "hidden" : undefined,
    backfaceVisibility: enableTapGestures ? "hidden" : undefined,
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
  return {
    onTapStart: enableTapGestures ? handleTapStart : undefined,
    onTap: enableTapGestures ? handleTapEnd : undefined,
    onTapCancel: enableTapGestures ? handleTapEnd : undefined,
    onPointerDown: rendersRipple ? handlePointerDown : undefined,
  };
}

export default function LiquidGlassMobile(
  props: Readonly<LiquidGlassMobileProps>,
) {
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
    springScale = false,
    roundedClass = "rounded-full",
    variant,
    tint,
    ref,
    ...domProps
  } = props;

  const isMotionReduced = usePrefersReducedMotion();
  const { enableTapGestures, rendersRipple } = resolveMobileGestureFlags(
    as,
    springScale,
    isMotionReduced,
    domProps.disabled,
    domProps["aria-disabled"],
  );

  const elementRef = useRef<HTMLElement | null>(null);
  const handleRef = useComposedRefs(elementRef, ref);

  const { scaleX, scaleY, tapWillChange, handleTapStart, handleTapEnd } =
    useMobileTapScale(elementRef, enableTapGestures);

  const {
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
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

LiquidGlassMobile.displayName = "LiquidGlassMobile";
