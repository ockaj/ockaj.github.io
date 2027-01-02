import { useEffect, useLayoutEffect, type CSSProperties } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { animate, m, type MotionValue } from "motion/react";
import { cn } from "cn";
import Ripple from "./Ripple";
import type { RippleWillChange } from "./useRipple";
import {
  HIGHLIGHT_RADIUS,
  HIGHLIGHT_TARGET_RADIUS,
  resolveBaseRadius,
  resolveContextHighlightClass,
} from "./liquidGlassUtils";
import type { TabOrientation } from "./types";
import type { ReadonlyTabsStore } from "./liquidGlassStore";
import {
  computeTabSnapshotFromSlice,
  selectHighlightSnapshotSlice,
  type TabValue,
} from "./tabScaleMath";

interface PillInnerSharedProps {
  innerClass: string;
  contextHighlightStyle?: CSSProperties;
  willChange: boolean;
  isMotionReduced: boolean;
  totalScaleX: MotionValue<number>;
  totalScaleY: MotionValue<number>;
  rippleX: MotionValue<number>;
  rippleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
  rippleWillChange: MotionValue<RippleWillChange>;
  rippleScaleX: MotionValue<number>;
  rippleScaleY: MotionValue<number>;
}

interface MobileCompositorPillInnerProps extends PillInnerSharedProps {
  effectiveRoundedClass: string;
  mobileActiveBorderRadius: MotionValue<string>;
}

function MobileCompositorPillInner({
  innerClass,
  contextHighlightStyle,
  willChange,
  isMotionReduced,
  effectiveRoundedClass,
  mobileActiveBorderRadius,
  totalScaleX,
  totalScaleY,
  rippleX,
  rippleY,
  rippleScale,
  rippleOpacity,
  rippleWillChange,
  rippleScaleX,
  rippleScaleY,
}: Readonly<MobileCompositorPillInnerProps>) {
  const innerStyle = {
    scaleX: totalScaleX,
    scaleY: totalScaleY,
    transformOrigin: "center center",
    willChange: willChange ? "transform" : "auto",
    ...contextHighlightStyle,
  } as unknown as CSSProperties;

  const activeSurfaceStyle = {
    borderRadius: mobileActiveBorderRadius,
  } as unknown as CSSProperties;

  return (
    <m.span className={innerClass} style={innerStyle}>
      <m.span
        aria-hidden="true"
        className={cn("highlight-pill-active-surface", effectiveRoundedClass)}
        style={activeSurfaceStyle}
      >
        {!isMotionReduced ? (
          <Ripple
            rippleX={rippleX}
            rippleY={rippleY}
            rippleScale={rippleScale}
            rippleOpacity={rippleOpacity}
            rippleWillChange={rippleWillChange}
            rippleScaleX={rippleScaleX}
            rippleScaleY={rippleScaleY}
          />
        ) : null}
      </m.span>
    </m.span>
  );
}

interface CounterScaledPillInnerProps extends PillInnerSharedProps {
  effectiveRoundedClass: string;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  pillWidth: number;
  pillHeight: number;
}

function CounterScaledPillInner({
  innerClass,
  contextHighlightStyle,
  willChange,
  isMotionReduced,
  effectiveRoundedClass,
  scaleX,
  scaleY,
  pillWidth,
  pillHeight,
  totalScaleX,
  totalScaleY,
  rippleX,
  rippleY,
  rippleScale,
  rippleOpacity,
  rippleWillChange,
  rippleScaleX,
  rippleScaleY,
}: Readonly<CounterScaledPillInnerProps>) {
  const innerStyle = {
    "--base-radius": resolveBaseRadius(effectiveRoundedClass),
    "--pill-w": `${pillWidth}px`,
    "--pill-h": `${pillHeight}px`,
    "--scale-x": totalScaleX,
    "--scale-y": totalScaleY,
    "--expand-x": scaleX,
    "--expand-y": scaleY,
    "--target-radius": HIGHLIGHT_TARGET_RADIUS,
    scaleX: totalScaleX,
    scaleY: totalScaleY,
    borderRadius: HIGHLIGHT_RADIUS,
    transformOrigin: "center center",
    willChange: willChange ? "transform" : "auto",
    ...contextHighlightStyle,
  } as unknown as CSSProperties;

  return (
    <m.span className={innerClass} style={innerStyle}>
      {!isMotionReduced ? (
        <Ripple
          rippleX={rippleX}
          rippleY={rippleY}
          rippleScale={rippleScale}
          rippleOpacity={rippleOpacity}
          rippleWillChange={rippleWillChange}
          rippleScaleX={rippleScaleX}
          rippleScaleY={rippleScaleY}
        />
      ) : null}
    </m.span>
  );
}

interface DraggableTabHighlightProps {
  store: ReadonlyTabsStore;
  orientation: TabOrientation;
  isMobileNav: boolean;
  isTouchDevice: boolean;
  pillX: MotionValue<number>;
  pillY: MotionValue<number>;
  totalScaleX: MotionValue<number>;
  totalScaleY: MotionValue<number>;
  mobileActiveBorderRadius: MotionValue<string>;
  pillOpacity: MotionValue<number>;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  hasUnequalTabs: boolean;
  baseWidthMv: MotionValue<number>;
  baseHeightMv: MotionValue<number>;
  getTabDimensionsForValue: (val: TabValue) => {
    width: number;
    height: number;
  };
  effectiveRoundedClass: string;
  contextHighlightClass: string;
  contextHighlightStyle?: CSSProperties;
  prefersReducedMotion: boolean;
  rippleX: MotionValue<number>;
  rippleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
  rippleWillChange: MotionValue<RippleWillChange>;
  rippleScaleX: MotionValue<number>;
  rippleScaleY: MotionValue<number>;
}

function DraggableTabHighlight({
  store,
  orientation,
  isMobileNav,
  isTouchDevice,
  pillX,
  pillY,
  totalScaleX,
  totalScaleY,
  mobileActiveBorderRadius,
  pillOpacity,
  scaleX,
  scaleY,
  hasUnequalTabs,
  baseWidthMv,
  baseHeightMv,
  getTabDimensionsForValue,
  effectiveRoundedClass,
  contextHighlightClass,
  contextHighlightStyle,
  prefersReducedMotion,
  rippleX,
  rippleY,
  rippleScale,
  rippleOpacity,
  rippleWillChange,
  rippleScaleX,
  rippleScaleY,
}: Readonly<DraggableTabHighlightProps>) {
  const isMotionReduced = Boolean(prefersReducedMotion);
  const highlightSlice = useStore(
    store,
    useShallow((state) => selectHighlightSnapshotSlice(state, isTouchDevice)),
  );

  const dimensions = getTabDimensionsForValue(highlightSlice.pillTargetValue);
  const snapshot = computeTabSnapshotFromSlice(highlightSlice, dimensions, {
    orientation,
    isMobileNav,
    prefersReducedMotion: isMotionReduced,
  });

  useEffect(() => {
    return () => {
      scaleX.stop();
      scaleY.stop();
    };
  }, [scaleX, scaleY]);

  useLayoutEffect(() => {
    if (isMotionReduced) {
      if (scaleX.get() !== snapshot.targetScaleX) {
        scaleX.jump(snapshot.targetScaleX);
      }
      if (scaleY.get() !== snapshot.targetScaleY) {
        scaleY.jump(snapshot.targetScaleY);
      }
      return;
    }
    if (
      !scaleX.isAnimating() &&
      scaleX.get() === snapshot.targetScaleX &&
      !scaleY.isAnimating() &&
      scaleY.get() === snapshot.targetScaleY
    ) {
      return;
    }
    animate(scaleX, snapshot.targetScaleX, snapshot.scaleSpringX);
    animate(scaleY, snapshot.targetScaleY, snapshot.scaleSpringY);
  }, [
    isMotionReduced,
    scaleX,
    scaleY,
    snapshot.targetScaleX,
    snapshot.targetScaleY,
    snapshot.scaleSpringX,
    snapshot.scaleSpringY,
  ]);

  const resolvedClass = resolveContextHighlightClass(
    contextHighlightClass,
    snapshot.isNavbarActive,
  );

  const skipRadiusCounterScale = isMobileNav && !hasUnequalTabs;

  const outerStyle = {
    width: baseWidthMv,
    height: baseHeightMv,
    x: pillX,
    y: pillY,
    opacity: pillOpacity,
    willChange: snapshot.willChange ? "transform" : "auto",
  } as unknown as CSSProperties;

  const innerClass = cn(
    "absolute inset-0 highlight-pill",
    skipRadiusCounterScale ? "highlight-pill-dual" : "overflow-hidden",
    effectiveRoundedClass,
    resolvedClass,
  );

  const sharedInnerProps: PillInnerSharedProps = {
    innerClass,
    contextHighlightStyle,
    willChange: snapshot.willChange,
    isMotionReduced,
    totalScaleX,
    totalScaleY,
    rippleX,
    rippleY,
    rippleScale,
    rippleOpacity,
    rippleWillChange,
    rippleScaleX,
    rippleScaleY,
  };

  return (
    <m.span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-0 left-0 z-0",
        effectiveRoundedClass,
      )}
      style={outerStyle}
    >
      {skipRadiusCounterScale ? (
        <MobileCompositorPillInner
          {...sharedInnerProps}
          effectiveRoundedClass={effectiveRoundedClass}
          mobileActiveBorderRadius={mobileActiveBorderRadius}
        />
      ) : (
        <CounterScaledPillInner
          {...sharedInnerProps}
          effectiveRoundedClass={effectiveRoundedClass}
          scaleX={scaleX}
          scaleY={scaleY}
          pillWidth={dimensions.width}
          pillHeight={dimensions.height}
        />
      )}
    </m.span>
  );
}
DraggableTabHighlight.displayName = "DraggableTabHighlight";

export default DraggableTabHighlight;
