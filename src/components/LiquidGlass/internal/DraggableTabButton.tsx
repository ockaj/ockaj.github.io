import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { mergeProps } from "@base-ui/react/merge-props";
import { useResizeObserver } from "../../../hooks/useResizeObserver";
import { cn } from "cn";
import { getEntryDimensions } from "./liquidGlassUtils";
import {
  computeTabSnapshotFromSlice,
  selectDraggableTabSnapshotSlice,
} from "./tabScaleMath";
import { useTabsContext } from "./useTabsShell";
import {
  TAB_BUTTON_BASE_CLASS,
  computeTabAriaProps,
  handleOrientedTabKeyDown,
  resolveTabLabelClass,
  resolveTabRole,
  type DraggableTabBridge,
  type TabButtonBaseProps,
} from "./tabButtonShared";

const DEFAULT_TAB_DIMENSIONS = { width: 120, height: 36 } as const;

interface DraggableTabButtonProps extends TabButtonBaseProps {
  dragBridge: DraggableTabBridge;
}

export function DraggableTabButton({
  value,
  children,
  className = "",
  activeClassName = "",
  roundedClass: _tabRoundedClass,
  highlightClassName: _highlightClassName,
  onClick,
  disabled = false,
  dragBridge,
  ...rest
}: Readonly<DraggableTabButtonProps>) {
  const { state, actions, meta } = useTabsContext();
  const {
    orientation,
    isMobileNav,
    isTouchDevice,
    role: parentRole,
    prefersReducedMotion,
  } = state;
  const {
    registerTab,
    releaseTab,
    cancelTabPress,
    leaveTab,
    hoverTab,
    selectTab,
    onChange,
  } = actions;
  const { store } = meta;

  useLayoutEffect(() => {
    return registerTab(value);
  }, [registerTab, value]);

  const snapshotSlice = useStore(
    store,
    useShallow((s) => selectDraggableTabSnapshotSlice(s, value, isTouchDevice)),
  );

  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => {
    dragBridge.registerTabElement(value, buttonRef.current);
    dragBridge.measureTabs();
    return () => {
      dragBridge.registerTabElement(value, null);
    };
  }, [dragBridge, value]);

  useResizeObserver(buttonRef, (entry) => {
    const { width, height } = getEntryDimensions(entry);
    if (width > 0 && height > 0) {
      dragBridge.measureTabs();
    }
  });

  const { isActive, isDragPreview, hasDragPreview, showHighlight } =
    computeTabSnapshotFromSlice(snapshotSlice, DEFAULT_TAB_DIMENSIONS, {
      orientation,
      isMobileNav,
      prefersReducedMotion,
    });

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    dragBridge.handleTabPointerDown(value, e);
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (dragBridge.isGrabActive()) return;
    releaseTab(value, e.pointerType);
  };

  const handleMouseLeave = () => {
    if (dragBridge.isGrabActive()) return;
    leaveTab(value);
  };

  const handleMouseEnter = () => {
    if (disabled) return;
    hoverTab(value);
  };

  const selectOption = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (dragBridge.consumeDragClickSuppression()) {
      e.preventDefault();
      return;
    }
    selectTab(value);
    onChange?.(value);
    onClick?.(e);
  };

  const tabRole = resolveTabRole(rest.role, parentRole);
  const isTabRole = tabRole === "tab";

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
    className: cn(
      TAB_BUTTON_BASE_CLASS,
      showHighlight ? "touch-none" : "touch-pan-y",
      className,
      resolvedLabelClass,
    ),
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
      {children}
    </button>
  );
}
DraggableTabButton.displayName = "DraggableTabButton";
