import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useStore } from "zustand";
import { mergeProps } from "@base-ui/react/merge-props";
import { useResizeObserver } from "../../../hooks/useResizeObserver";
import { cn } from "cn";
import { getEntryDimensions } from "./liquidGlassUtils";
import {
  DRAGGABLE_TAB_ACTIVE_BIT,
  DRAGGABLE_TAB_LABEL_ACTIVE_BIT,
  DRAGGABLE_TAB_LABEL_PREVIEW_BIT,
  DRAGGABLE_TAB_TOUCH_DRAG_BIT,
  selectDraggableTabMask,
} from "./tabScaleMath";
import { useTabsContext } from "./useTabsShell";
import {
  TAB_BUTTON_BASE_CLASS,
  computeTabAriaProps,
  handleOrientedTabKeyDown,
  resolveTabRole,
  type DraggableTabBridge,
  type TabButtonBaseProps,
} from "./tabButtonShared";

interface DraggableTabButtonProps extends TabButtonBaseProps {
  dragBridge: DraggableTabBridge;
}

export function DraggableTabButton({
  value,
  children,
  className = "",
  activeClassName = "",
  roundedClass: _tabRoundedClass,
  onClick,
  disabled = false,
  dragBridge,
  ...rest
}: Readonly<DraggableTabButtonProps>) {
  const { state, actions, meta } = useTabsContext();
  const { orientation, isMobileNav, role: parentRole } = state;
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

  const tabMask = useStore(store, (s) => selectDraggableTabMask(s, value));
  const isActive = (tabMask & DRAGGABLE_TAB_ACTIVE_BIT) !== 0;
  const canTouchDrag = (tabMask & DRAGGABLE_TAB_TOUCH_DRAG_BIT) !== 0;
  const isLabelActive = (tabMask & DRAGGABLE_TAB_LABEL_ACTIVE_BIT) !== 0;
  const isDragPreview = (tabMask & DRAGGABLE_TAB_LABEL_PREVIEW_BIT) !== 0;

  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => {
    dragBridge.registerTabElement(value, buttonRef.current);
    dragBridge.measureTabs();
    return () => {
      dragBridge.registerTabElement(value, null);
    };
  }, [dragBridge, value]);

  useResizeObserver(isMobileNav ? null : buttonRef, (entry) => {
    const { width, height } = getEntryDimensions(entry);
    if (width > 0 && height > 0) {
      dragBridge.measureTabs();
    }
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

  let resolvedLabelClass: string;
  if (isDragPreview) {
    resolvedLabelClass = "text-text-primary";
  } else if (isLabelActive) {
    resolvedLabelClass = activeClassName;
  } else {
    resolvedLabelClass = "";
  }

  const inactiveTouchAction = isMobileNav ? "touch-pan-xy" : "touch-pan-y";
  const buttonProps = mergeProps<"button">(rest, {
    disabled,
    onClick: selectOption,
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onPointerCancel: cancelTabPress,
    onMouseLeave: handleMouseLeave,
    onMouseEnter: handleMouseEnter,
    className: cn(
      TAB_BUTTON_BASE_CLASS,
      canTouchDrag ? "touch-none" : inactiveTouchAction,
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
    <button ref={buttonRef} {...buttonProps} type="button">
      {children}
    </button>
  );
}
DraggableTabButton.displayName = "DraggableTabButton";
