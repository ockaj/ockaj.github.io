---
trigger: model_decision
description: Motion/react compositor animation and reduced-motion UX policy.
---

# Motion Guidelines

`motion/react` imports, `usePrefersReducedMotion()`, `SPRING` preset usage, and dead-spring checks are enforced by ESLint and `scripts/verify-gate.mjs`.

- **Compositor-only properties:** Animate `opacity` and independent transforms (`x`, `y`, `scale`, `rotate`); use `layout` / `layoutId` for layout morphs instead of animating `height`, `width`, `top`, `left`, or `margin`.
- **Reduced motion UX:** Replace vestibular motion with 150 ms opacity cross-fades via `REDUCED_MOTION_TRANSITION` (`src/utils/motionVariants.ts`), suppressing stagger delays and spring bounce.
- **Shared variants:** Reuse `modalVariants` for center modals and pass `custom={prefersReducedMotion}` to drawer child containers using `drawerItemVariants`.
