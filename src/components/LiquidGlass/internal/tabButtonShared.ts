import type {
  ComponentPropsWithoutRef,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from "react";
import type { TabValue } from "./tabScaleMath";
import type { TabOrientation } from "./types";

export interface DraggableTabBridge {
  registerTabElement: (val: TabValue, el: HTMLButtonElement | null) => void;
  measureTabs: () => void;
  handleTabPointerDown: (
    val: TabValue,
    e: PointerEvent<HTMLButtonElement>,
  ) => boolean;
  consumeDragClickSuppression: () => boolean;
  isGrabActive: () => boolean;
}

export interface TabButtonBaseProps extends Omit<
  ComponentPropsWithoutRef<"button">,
  "value" | "children"
> {
  value: TabValue;
  children?: ReactNode;
  activeClassName?: string;
  roundedClass?: string;
  highlightClassName?: string;
}

export const TAB_BUTTON_BASE_CLASS =
  "relative z-10 transition-colors duration-200 select-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none";

export function handleOrientedTabKeyDown(
  e: KeyboardEvent<HTMLButtonElement>,
  orientation: TabOrientation,
): void {
  const nextKey = orientation === "vertical" ? "ArrowDown" : "ArrowRight";
  const prevKey = orientation === "vertical" ? "ArrowUp" : "ArrowLeft";

  if (
    e.key !== nextKey &&
    e.key !== prevKey &&
    e.key !== "Home" &&
    e.key !== "End"
  ) {
    return;
  }

  const tabs = Array.from(
    e.currentTarget
      .closest('[role="tablist"]')
      ?.querySelectorAll('[role="tab"]:not(:disabled)') ?? [],
  );
  if (tabs.length === 0) return;
  const idx = tabs.indexOf(e.currentTarget);
  if (idx === -1) return;

  let nextIdx: number;
  if (e.key === nextKey) {
    nextIdx = (idx + 1) % tabs.length;
  } else if (e.key === prevKey) {
    nextIdx = (idx - 1 + tabs.length) % tabs.length;
  } else if (e.key === "Home") {
    nextIdx = 0;
  } else {
    nextIdx = tabs.length - 1;
  }

  e.preventDefault();
  const nextTab = tabs[nextIdx] as HTMLButtonElement;
  nextTab.focus();
  nextTab.click();
}

export function computeTabAriaProps(
  restAriaSelected: boolean | undefined,
  restTabIndex: number | undefined,
  restAriaCurrent: ComponentPropsWithoutRef<"button">["aria-current"],
  isTabRole: boolean,
  isActive: boolean,
) {
  let computedAriaSelected = restAriaSelected;
  if (computedAriaSelected === undefined && isTabRole) {
    computedAriaSelected = isActive;
  }

  let computedTabIndex = restTabIndex;
  if (computedTabIndex === undefined && isTabRole) {
    computedTabIndex = isActive ? 0 : -1;
  }

  let computedAriaCurrent = restAriaCurrent;
  if (computedAriaCurrent === undefined && !isTabRole && isActive) {
    computedAriaCurrent = "page";
  }

  return {
    computedAriaSelected,
    computedTabIndex,
    computedAriaCurrent,
  };
}

export function resolveTabRole(
  explicitRole: string | null | undefined,
  parentRole: string | null | undefined,
): string | undefined {
  if (explicitRole !== undefined) {
    return explicitRole ?? undefined;
  }
  if (parentRole === null) {
    return undefined;
  }
  return "tab";
}

export function resolveTabLabelClass(
  hasDragPreview: boolean,
  isDragPreview: boolean,
  isActive: boolean,
  activeClassName: string,
): string {
  if (hasDragPreview) {
    return isDragPreview ? "text-text-primary" : "";
  }
  return isActive ? activeClassName : "";
}
