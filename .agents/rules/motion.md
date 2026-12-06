---
trigger: model_decision
description: Motion/react compositor animation, frame.read batching, shared reveal/modal helpers, and reduced-motion UX.
---

# Motion Guidelines

`motion/react` imports, `usePrefersReducedMotion()`, `SPRING` preset usage, and dead-spring checks are enforced by ESLint and `scripts/verify-gate.mjs`.

- **Compositor-only properties:** Animate `opacity` and independent transforms (`x`, `y`, `scale`, `rotate`); use `layout` / `layoutId` for layout morphs instead of animating `height`, `width`, `top`, `left`, or `margin`.
- **Frame-batched reads & dynamic promotion:** Batch `getBoundingClientRect()` inside Motion's `frame.read()` (coalescing high-frequency pointer/mouse events to once per frame), and toggle `will-change: transform` only while an interaction is active rather than setting permanent CSS `will-change`.
- **Reduced motion UX:** Replace vestibular motion with 150 ms opacity cross-fades via `REDUCED_MOTION_TRANSITION` (`src/utils/motionVariants.ts`), suppressing stagger delays, spring bounce, and desktop specular sheen subscriptions.
- **Shared helpers:** Reuse `modalVariants` for center modals, `getSectionRevealProps()` for Boneyard-safe section reveals, and `DialogBackdrop` for modal/drawer backdrops; keep drawer content static on the sliding surface.
