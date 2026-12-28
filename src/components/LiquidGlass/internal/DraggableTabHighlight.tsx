import { useEffect, useLayoutEffect, type CSSProperties } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  animate,
  clamp,
  m,
  useTransform,
  type MotionValue,
} from "motion/react";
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
  selectTabSnapshotSlice,
  type TabGeometry,
  type TabValue,
} from "./tabScaleMath";
import {
  BASE_PILL_HEIGHT,
  BASE_PILL_WIDTH,
  clampPillScaleXForTrack,
  interpolateTabField,
} from "./tabDragPhysics";

const DRAG_STRETCH_X = 0.12;
const DRAG_STRETCH_Y = 0.07;

interface DraggableTabHighlightProps {
  store: ReadonlyTabsStore;
  getTabGeometries: () => readonly TabGeometry[];
  orientation: TabOrientation;
  isMobileNav: boolean;
  isTouchDevice: boolean;
  pillTargetValue: TabValue;
  pillCenterX: MotionValue<number>;
  smoothPillWidth: MotionValue<number>;
  dragStretch: MotionValue<number>;
  pillOpacity: MotionValue<number>;
  layoutVersionMv: MotionValue<number>;
  squishScaleX?: MotionValue<number>;
  squishScaleY?: MotionValue<number>;
  wallPinSide?: MotionValue<number>;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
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
}

function DraggableTabHighlight({
  store,
  getTabGeometries,
  orientation,
  isMobileNav,
  isTouchDevice,
  pillTargetValue,
  pillCenterX,
  smoothPillWidth,
  dragStretch,
  pillOpacity,
  layoutVersionMv,
  squishScaleX,
  squishScaleY,
  wallPinSide,
  scaleX,
  scaleY,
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
}: Readonly<DraggableTabHighlightProps>) {
  const isMotionReduced = Boolean(prefersReducedMotion);
  const snapshotSlice = useStore(
    store,
    useShallow((state) =>
      selectTabSnapshotSlice(state, pillTargetValue, isTouchDevice),
    ),
  );

  const dimensions = getTabDimensionsForValue(pillTargetValue);
  const snapshot = computeTabSnapshotFromSlice(snapshotSlice, dimensions, {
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

  const totalScaleX = useTransform(() => {
    layoutVersionMv.get();
    const tabs = getTabGeometries();
    const centerX = pillCenterX.get();
    const morphX = smoothPillWidth.get() / BASE_PILL_WIDTH;
    const pin = wallPinSide ? wallPinSide.get() : 0;
    const stretchVal = dragStretch.get();
    const s = isMotionReduced || pin !== 0 ? 0 : stretchVal;
    const tabCount = tabs.length;
    const countMult = tabCount > 0 ? clamp(0.4, 1, (tabCount - 1) / 3) : 1;
    const stretchX = 1 + s * DRAG_STRETCH_X * countMult;
    const squishX = squishScaleX ? squishScaleX.get() : 1;
    const candidate = morphX * scaleX.get() * stretchX * squishX;
    if (pin !== 0 && tabs.length > 0) {
      return candidate;
    }
    return clampPillScaleXForTrack(centerX, BASE_PILL_WIDTH, candidate, tabs);
  });

  const pillX = useTransform(() => {
    layoutVersionMv.get();
    const centerX = pillCenterX.get();
    const currentScaleX = scaleX.get();
    const currentTotalScaleX = totalScaleX.get();
    const pin = wallPinSide ? wallPinSide.get() : 0;
    if (pin !== 0) {
      const tabs = getTabGeometries();
      if (tabs.length > 0) {
        const halfW = (BASE_PILL_WIDTH * currentTotalScaleX) / 2;
        if (pin < 0) {
          const first = tabs[0];
          const overhang = clamp(
            0,
            4.5,
            (first.width * (currentScaleX - 1)) / 2,
          );
          return first.left - overhang + halfW - BASE_PILL_WIDTH / 2;
        }
        const last = tabs[tabs.length - 1];
        const overhang = clamp(0, 4.5, (last.width * (currentScaleX - 1)) / 2);
        return last.left + last.width + overhang - halfW - BASE_PILL_WIDTH / 2;
      }
    }
    return centerX - BASE_PILL_WIDTH / 2;
  });

  const pillHeight = useTransform(() => {
    layoutVersionMv.get();
    const tabs = getTabGeometries();
    return interpolateTabField(
      pillCenterX.get(),
      tabs,
      "height",
      BASE_PILL_HEIGHT,
    );
  });

  const pillY = useTransform(() => {
    layoutVersionMv.get();
    const tabs = getTabGeometries();
    const top = interpolateTabField(pillCenterX.get(), tabs, "top", 0);
    return top + pillHeight.get() / 2 - BASE_PILL_HEIGHT / 2;
  });

  const totalScaleY = useTransform(() => {
    layoutVersionMv.get();
    const tabCount = getTabGeometries().length;
    const morphY = pillHeight.get() / BASE_PILL_HEIGHT;
    const pin = wallPinSide ? wallPinSide.get() : 0;
    const stretchVal = dragStretch.get();
    const s = isMotionReduced || pin !== 0 ? 0 : stretchVal;
    const isBinary = tabCount > 0 && tabCount <= 2;
    const countMult = tabCount > 0 ? clamp(0.4, 1, (tabCount - 1) / 3) : 1;
    const stretchY = isBinary ? 1 : 1 - s * DRAG_STRETCH_Y * countMult;
    const squishY = squishScaleY ? squishScaleY.get() : 1;
    return morphY * scaleY.get() * stretchY * squishY;
  });

  const rippleScaleX = useTransform(
    () => rippleScale.get() / Math.max(totalScaleX.get(), 0.01),
  );
  const rippleScaleY = useTransform(
    () => rippleScale.get() / Math.max(totalScaleY.get(), 0.01),
  );

  const resolvedClass = resolveContextHighlightClass(
    contextHighlightClass,
    snapshot.isNavbarActive,
  );

  const outerStyle = {
    width: BASE_PILL_WIDTH,
    height: BASE_PILL_HEIGHT,
    x: pillX,
    y: pillY,
    opacity: pillOpacity,
    willChange: snapshot.willChange ? "transform" : "auto",
  } as unknown as CSSProperties;

  const innerStyle = {
    "--base-radius": resolveBaseRadius(effectiveRoundedClass),
    "--pill-w": `${dimensions.width}px`,
    "--pill-h": `${dimensions.height}px`,
    "--scale-x": totalScaleX,
    "--scale-y": totalScaleY,
    "--expand-x": scaleX,
    "--expand-y": scaleY,
    "--target-radius": HIGHLIGHT_TARGET_RADIUS,
    scaleX: totalScaleX,
    scaleY: totalScaleY,
    borderRadius: HIGHLIGHT_RADIUS,
    transformOrigin: "center center",
    willChange: snapshot.willChange ? "transform" : "auto",
    ...contextHighlightStyle,
  } as unknown as CSSProperties;

  const innerClass = cn(
    "absolute inset-0 highlight-pill overflow-hidden",
    effectiveRoundedClass,
    resolvedClass,
  );

  return (
    <m.span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-0 left-0 z-0 hidden md:block",
        effectiveRoundedClass,
      )}
      style={outerStyle}
    >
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
    </m.span>
  );
}
DraggableTabHighlight.displayName = "DraggableTabHighlight";

export default DraggableTabHighlight;
