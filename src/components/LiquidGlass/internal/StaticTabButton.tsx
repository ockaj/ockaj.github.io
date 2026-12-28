import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { mergeProps } from "@base-ui/react/merge-props";
import {
  animate,
  cancelFrame,
  frame,
  type MotionValue,
  type Process,
  type Transition,
} from "motion/react";
import { useResizeObserver } from "../../../hooks/useResizeObserver";
import { cn } from "cn";
import { SPRING } from "../../../utils/springConfig";
import {
  computeOuterHighlightStyle,
  getEntryDimensions,
  resolveContextHighlightClass,
} from "./liquidGlassUtils";
import {
  computeTabSnapshotFromSlice,
  selectTabSnapshotSlice,
} from "./tabScaleMath";
import { TabHighlight } from "./TabHighlight";
import { useTabsContext } from "./useTabsShell";
import {
  TAB_BUTTON_BASE_CLASS,
  computeTabAriaProps,
  handleOrientedTabKeyDown,
  resolveTabLabelClass,
  resolveTabRole,
  type TabButtonBaseProps,
} from "./tabButtonShared";

const HIGHLIGHT_TRANSITION = { layout: SPRING.highlight } as const;
const REDUCED_LAYOUT_TRANSITION = { layout: { duration: 0 } } as const;

function useTabScaleAnimation(
  showHighlight: boolean,
  prefersReducedMotion: boolean,
  scaleX: MotionValue<number>,
  scaleY: MotionValue<number>,
  targetScaleX: number,
  targetScaleY: number,
  scaleSpringX: Transition,
  scaleSpringY: Transition,
) {
  useLayoutEffect(() => {
    if (!showHighlight) return;
    if (prefersReducedMotion) {
      if (scaleX.get() !== targetScaleX) {
        scaleX.jump(targetScaleX);
      }
      if (scaleY.get() !== targetScaleY) {
        scaleY.jump(targetScaleY);
      }
      return;
    }
    if (
      !scaleX.isAnimating() &&
      scaleX.get() === targetScaleX &&
      !scaleY.isAnimating() &&
      scaleY.get() === targetScaleY
    ) {
      return;
    }
    animate(scaleX, targetScaleX, scaleSpringX);
    animate(scaleY, targetScaleY, scaleSpringY);
    return () => {
      scaleX.stop();
      scaleY.stop();
    };
  }, [
    showHighlight,
    prefersReducedMotion,
    scaleX,
    scaleY,
    targetScaleX,
    targetScaleY,
    scaleSpringX,
    scaleSpringY,
  ]);
}

function useTabFrameMeasure(
  setDimensions: React.Dispatch<
    React.SetStateAction<{ width: number; height: number }>
  >,
) {
  const measureProcessRef = useRef<Process | null>(null);

  useEffect(() => {
    return () => {
      if (measureProcessRef.current) {
        cancelFrame(measureProcessRef.current);
        measureProcessRef.current = null;
      }
    };
  }, []);

  return (el: HTMLButtonElement) => {
    if (measureProcessRef.current) {
      cancelFrame(measureProcessRef.current);
    }
    measureProcessRef.current = frame.read(() => {
      measureProcessRef.current = null;
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      if (width > 0 && height > 0) {
        setDimensions((prev) =>
          prev.width === width && prev.height === height
            ? prev
            : { width, height },
        );
      }
    });
  };
}

export function StaticTabButton({
  value,
  children,
  className = "",
  activeClassName = "",
  roundedClass: tabRoundedClass,
  highlightClassName = "",
  onClick,
  disabled = false,
  ...rest
}: Readonly<TabButtonBaseProps>) {
  const { state, actions, meta } = useTabsContext();
  const {
    orientation,
    isMobileNav,
    isTouchDevice,
    roundedClass: contextRoundedClass,
    highlightClassName: contextHighlightClass,
    highlightStyle: contextHighlightStyle,
    role: parentRole,
    prefersReducedMotion,
    disableAnimation,
  } = state;
  const {
    registerTab,
    pressTab,
    releaseTab,
    cancelTabPress,
    leaveTab,
    hoverTab,
    selectTab,
    notifyLayoutComplete,
    onChange,
  } = actions;
  const { store, layoutId, scaleX, scaleY, ripple } = meta;
  const isInstant = prefersReducedMotion || disableAnimation;

  useLayoutEffect(() => {
    return registerTab(value);
  }, [registerTab, value]);

  const snapshotSlice = useStore(
    store,
    useShallow((s) => selectTabSnapshotSlice(s, value, isTouchDevice)),
  );

  const effectiveRoundedClass = tabRoundedClass ?? contextRoundedClass;

  const layoutTransition = isInstant
    ? REDUCED_LAYOUT_TRANSITION
    : HIGHLIGHT_TRANSITION;

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 120, height: 36 });
  const scheduleMeasureFromElement = useTabFrameMeasure(setDimensions);

  const {
    isActive,
    isDragPreview,
    hasDragPreview,
    showHighlight,
    isNavbarActive,
    willChange,
    targetScaleX,
    targetScaleY,
    scaleSpringX,
    scaleSpringY,
  } = computeTabSnapshotFromSlice(snapshotSlice, dimensions, {
    orientation,
    isMobileNav,
    prefersReducedMotion: isInstant,
  });

  useResizeObserver(showHighlight && !isInstant ? buttonRef : null, (entry) => {
    const { width, height } = getEntryDimensions(entry);
    if (width > 0 && height > 0) {
      setDimensions((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height },
      );
    }
  });

  useTabScaleAnimation(
    showHighlight,
    isInstant,
    scaleX,
    scaleY,
    targetScaleX,
    targetScaleY,
    scaleSpringX,
    scaleSpringY,
  );

  useLayoutEffect(() => {
    if (showHighlight) {
      ripple?.clearIfNotOwner(value);
    }
  }, [showHighlight, ripple, value]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!isInstant) {
      scheduleMeasureFromElement(e.currentTarget);
      if (showHighlight || (!isTouchDevice && e.pointerType !== "touch")) {
        ripple?.onPointerDown(e, value);
      }
    }
    pressTab(value, e.pointerType);
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    releaseTab(value, e.pointerType);
  };

  const handleMouseLeave = () => {
    leaveTab(value);
  };

  const handleMouseEnter = () => {
    if (disabled) return;
    hoverTab(value);
  };

  const selectOption = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!isInstant) {
      scheduleMeasureFromElement(e.currentTarget);
    }
    selectTab(value);
    onChange?.(value);
    onClick?.(e);
  };

  const tabRole = resolveTabRole(rest.role, parentRole);
  const isTabRole = tabRole === "tab";

  const outerHighlightClass =
    `absolute inset-0 z-[-1] pointer-events-none ${effectiveRoundedClass}`.trim();

  const outerHighlightStyle = showHighlight
    ? computeOuterHighlightStyle(
        effectiveRoundedClass,
        dimensions.width,
        dimensions.height,
        willChange,
      )
    : undefined;

  const resolvedContextHighlightClass = resolveContextHighlightClass(
    contextHighlightClass,
    isNavbarActive,
  );

  const innerHighlightClass = cn(
    "absolute inset-0 highlight-pill overflow-hidden",
    effectiveRoundedClass,
    resolvedContextHighlightClass,
    highlightClassName,
  );

  const { computedAriaSelected, computedTabIndex, computedAriaCurrent } =
    computeTabAriaProps(
      rest["aria-selected"] as boolean | undefined,
      rest.tabIndex,
      rest["aria-current"],
      isTabRole,
      isActive,
    );

  const resolvedLabelClass = resolveTabLabelClass(
    hasDragPreview,
    isDragPreview,
    isActive,
    activeClassName,
  );

  const buttonProps = mergeProps<"button">(rest, {
    type: "button",
    disabled,
    onClick: selectOption,
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onPointerCancel: cancelTabPress,
    onMouseLeave: handleMouseLeave,
    onMouseEnter: handleMouseEnter,
    className: cn(TAB_BUTTON_BASE_CLASS, className, resolvedLabelClass),
    role: tabRole,
    "aria-selected": computedAriaSelected,
    "aria-current": computedAriaCurrent,
    id: isTabRole ? (rest.id ?? `tab-${value}`) : rest.id,
    tabIndex: computedTabIndex,
    onKeyDown: isTabRole
      ? (e) => handleOrientedTabKeyDown(e, orientation)
      : undefined,
  });

  return (
    <button ref={buttonRef} {...buttonProps}>
      {outerHighlightStyle ? (
        <TabHighlight
          layoutId={layoutId}
          layoutTransition={layoutTransition}
          instant={isInstant}
          outerHighlightClass={outerHighlightClass}
          outerHighlightStyle={outerHighlightStyle}
          scaleX={scaleX}
          scaleY={scaleY}
          innerHighlightClass={innerHighlightClass}
          innerHighlightStyle={contextHighlightStyle}
          willChange={willChange}
          ripple={isInstant ? null : ripple}
          onLayoutAnimationComplete={notifyLayoutComplete}
        />
      ) : null}
      {children}
    </button>
  );
}
StaticTabButton.displayName = "StaticTabButton";
