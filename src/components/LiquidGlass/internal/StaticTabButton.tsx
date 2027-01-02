import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useStore } from "zustand";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { useTabsContext } from "./useTabsShell";
import {
  TAB_BUTTON_BASE_CLASS,
  computeTabAriaProps,
  handleOrientedTabKeyDown,
  resolveTabRole,
  type TabButtonBaseProps,
} from "./tabButtonShared";

export function StaticTabButton({
  value,
  children,
  className = "",
  activeClassName = "",
  roundedClass: _tabRoundedClass,
  onClick,
  disabled = false,
  ...rest
}: Readonly<TabButtonBaseProps>) {
  const { state, actions, meta } = useTabsContext();
  const {
    orientation,
    isTouchDevice,
    role: parentRole,
    prefersReducedMotion,
    disableAnimation,
  } = state;
  const {
    registerTab,
    registerTabElement,
    pressTab,
    releaseTab,
    cancelTabPress,
    leaveTab,
    hoverTab,
    selectTab,
    onChange,
  } = actions;
  const { store, ripple } = meta;
  const isInstant = prefersReducedMotion || disableAnimation;

  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => {
    const unregisterTab = registerTab(value);
    registerTabElement?.(value, buttonRef.current);
    return () => {
      registerTabElement?.(value, null);
      unregisterTab();
    };
  }, [registerTab, registerTabElement, value]);

  const isActive = useStore(store, (s) => s.activeValue === value);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (
      !isInstant &&
      (isActive || (!isTouchDevice && e.pointerType !== "touch"))
    ) {
      ripple?.onPointerDown(e, value);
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

  const resolvedLabelClass = isActive ? activeClassName : "";

  const buttonProps = mergeProps<"button">(rest, {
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
    <button ref={buttonRef} {...buttonProps} type="button">
      {children}
    </button>
  );
}
StaticTabButton.displayName = "StaticTabButton";
