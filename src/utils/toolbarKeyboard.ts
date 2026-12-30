import type { KeyboardEvent } from "react";

const TOOLBAR_ITEM_SELECTOR =
  '[data-toolbar-item]:not(:disabled):not([aria-disabled="true"])';

function isElementLike(value: unknown): value is HTMLElement {
  return (
    typeof value === "object" &&
    value !== null &&
    "matches" in value &&
    typeof (value as { matches?: unknown }).matches === "function"
  );
}

/**
 * Roving ArrowLeft / ArrowRight / Home / End focus handler for `role="toolbar"`
 * containers. Leaves embedded controls (tabs, inputs) and natural Tab stops intact.
 */
export function handleToolbarKeyDown(
  event: KeyboardEvent<HTMLElement>,
): void {
  if (event.defaultPrevented) return;
  const target = isElementLike(event.target) ? event.target : null;
  if (!target?.matches("[data-toolbar-item]")) return;

  const isRtl =
    typeof getComputedStyle === "function" &&
    getComputedStyle(event.currentTarget).direction === "rtl";
  const forwardKey = isRtl ? "ArrowLeft" : "ArrowRight";
  const backKey = isRtl ? "ArrowRight" : "ArrowLeft";

  let delta = 0;
  if (event.key === forwardKey) {
    delta = 1;
  } else if (event.key === backKey) {
    delta = -1;
  }

  let edge: 0 | -1 | null = null;
  if (event.key === "Home") {
    edge = 0;
  } else if (event.key === "End") {
    edge = -1;
  }

  if (delta === 0 && edge === null) return;

  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(TOOLBAR_ITEM_SELECTOR),
  ];
  const next =
    edge === null ? items[items.indexOf(target) + delta] : items.at(edge);

  if (!next) return;
  event.preventDefault();
  next.focus();
}
