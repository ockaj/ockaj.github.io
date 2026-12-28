import { type CSSProperties } from "react";
import { m, type MotionValue, type Transition } from "motion/react";
import Ripple from "./Ripple";
import { HIGHLIGHT_RADIUS, HIGHLIGHT_TARGET_RADIUS } from "./liquidGlassUtils";
import type { TabSharedRipple } from "./useTabsShell";

interface TabHighlightProps {
  layoutId: string;
  layoutTransition: Transition;
  instant: boolean;
  outerHighlightClass: string;
  outerHighlightStyle: CSSProperties;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  innerHighlightClass: string;
  innerHighlightStyle?: CSSProperties;
  willChange: boolean;
  ripple: TabSharedRipple | null;
  onLayoutAnimationComplete?: () => void;
}

export function TabHighlight({
  layoutId,
  layoutTransition,
  instant,
  outerHighlightClass,
  outerHighlightStyle,
  scaleX,
  scaleY,
  innerHighlightClass,
  innerHighlightStyle,
  willChange,
  ripple,
  onLayoutAnimationComplete,
}: Readonly<TabHighlightProps>) {
  if (instant) {
    return (
      <span className={outerHighlightClass} style={outerHighlightStyle}>
        <span className={innerHighlightClass} style={innerHighlightStyle} />
      </span>
    );
  }

  return (
    <m.span
      layoutId={layoutId}
      initial={false}
      className={outerHighlightClass}
      style={outerHighlightStyle}
      transition={layoutTransition}
      onLayoutAnimationComplete={onLayoutAnimationComplete}
    >
      <m.span
        className={innerHighlightClass}
        style={
          {
            "--scale-x": scaleX,
            "--scale-y": scaleY,
            "--target-radius": HIGHLIGHT_TARGET_RADIUS,
            scaleX,
            scaleY,
            borderRadius: HIGHLIGHT_RADIUS,
            transformOrigin: "center center",
            willChange: willChange ? "transform" : "auto",
            ...innerHighlightStyle,
          } as unknown as CSSProperties
        }
      >
        {ripple ? (
          <Ripple
            rippleX={ripple.rippleX}
            rippleY={ripple.rippleY}
            rippleScale={ripple.rippleScale}
            rippleOpacity={ripple.rippleOpacity}
            rippleWillChange={ripple.rippleWillChange}
          />
        ) : null}
      </m.span>
    </m.span>
  );
}
TabHighlight.displayName = "TabHighlight";
