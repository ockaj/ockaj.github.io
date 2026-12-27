/* Progressive enhancement (Chrome/Edge 135+): native clickable arrows using Soft Glass 14px chevrons.
 * Kept outside Tailwind/LightningCSS until LightningCSS supports CSS Overflow Level 5 `::scroll-button()`
 * without warnings, and appended directly to the emitted CSS bundle by vite/rawOverflowCssPlugin.ts. */
export const SCROLL_BUTTONS_CSS = /* css */ `
@supports selector(::scroll-button(inline-start)) {
  .badge-scroll-mask {
    --scroll-fade-size: 36px;
  }

  .badge-scroll-mask::scroll-button(inline-start),
  .badge-scroll-mask::scroll-button(inline-end) {
    position: absolute;
    inset-block: 0;
    margin-block: auto;
    z-index: 10;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 9999px;
    border: 1px solid rgb(255 255 255 / 0.14);
    background-color: hsl(var(--surface) / 0.85);
    background-repeat: no-repeat;
    background-position: center;
    background-size: 14px 14px;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.35);
    cursor: pointer;
    transition:
      opacity 150ms ease,
      border-color 150ms ease,
      scale 100ms ease-out;
  }

  .badge-scroll-mask::scroll-button(inline-start) {
    content: "" / "Scroll tags left";
    inset-inline-start: 0;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20' fill='none'%3E%3Cpath d='M12 5L7 10L12 15' stroke='%23f5f5f5' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  }

  .badge-scroll-mask::scroll-button(inline-end) {
    content: "" / "Scroll tags right";
    inset-inline-end: 0;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20' fill='none'%3E%3Cpath d='M8 5L13 10L8 15' stroke='%23f5f5f5' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  }

  .badge-scroll-mask::scroll-button(inline-start):hover:not(:disabled),
  .badge-scroll-mask::scroll-button(inline-start):focus-visible {
    border-color: hsl(var(--accent) / 0.5);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20' fill='none'%3E%3Cpath d='M12 5L7 10L12 15' stroke='%239b9cf2' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  }

  .badge-scroll-mask::scroll-button(inline-end):hover:not(:disabled),
  .badge-scroll-mask::scroll-button(inline-end):focus-visible {
    border-color: hsl(var(--accent) / 0.5);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20' fill='none'%3E%3Cpath d='M8 5L13 10L8 15' stroke='%239b9cf2' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  }

  .badge-scroll-mask::scroll-button(*):active:not(:disabled) {
    scale: 0.92;
  }

  .badge-scroll-mask::scroll-button(*):disabled {
    opacity: 0;
    pointer-events: none;
  }

  .badge-scroll-mask::scroll-button(*):focus-visible {
    outline: 2px solid hsl(var(--accent));
    outline-offset: 2px;
  }
}
`;
