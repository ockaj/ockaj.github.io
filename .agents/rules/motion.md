---
trigger: model_decision
description: Motion/react v15 compositor animation, frame batching, imperative MotionValue springs, AnimatePresence patterns, and custom reduced-motion UX.
---

# Motion Guidelines

`motion/react` imports, `usePrefersReducedMotion()`, `SPRING` preset usage, Base UI `*.Portal` / `*.Panel` `keepMounted` inside `<AnimatePresence>`, and dead-spring checks are enforced by ESLint and `scripts/verify-gate.mjs`.

- **Compositor-only properties & dynamic promotion:** Animate `opacity` and independent transforms (`x`, `y`, `scale`, `rotate`); use `layout` / `layoutId` for layout morphs instead of `height`, `width`, `top`, `left`, or `margin`. Toggle `will-change: transform` only while an interaction is active — avoid permanent CSS `will-change`, `translateZ(0)` (`transform-gpu`), or `backface-visibility: hidden` on 2D surfaces.
- **Frame-batched reads & zero-allocation hot paths:** Batch DOM reads (`getBoundingClientRect()`, scroll metrics) in Motion's `frame.read()` and coalesce high-frequency pointer/drag writes in `frame.update()`, reusing pre-allocated mutable buffers inside per-frame callbacks.
- **Springs & presets:** Always include `type: "spring"` on `SPRING` presets in `src/utils/springConfig.ts` (without it, `animate(mv, ...)` falls back to a 300 ms keyframe tween). Use `useSpring()` for continuous per-frame target streaming (drag, pointer tracking, sheen — `FollowAnimation` steers velocity analytically without restarting the spring), and `animate(mv, target, config)` with `mv.stop()` / `mv.isAnimating()` for discrete state transitions (tap press/release, tab snap).
- **Reduced motion UX:** Keep `usePrefersReducedMotion()` (`src/hooks/useMediaQuery.ts`) as the single source of truth (no `<MotionConfig reducedMotion="user">`). Reuse `REDUCED_MOTION_TRANSITION` (`src/utils/motionVariants.ts`) instead of inline `{ duration: 0.15 }`, and suppress stagger delays (via `custom` variant functions), scroll-linked `y` parallax, `layout={!prefersReducedMotion}`, and desktop physics/sheen subscriptions.
- **Shared helpers, `AnimatePresence` & `m.*` restraint:** Reuse `modalVariants`, `getSectionRevealProps()`, and `DialogBackdrop`; keep drawer content static on the sliding surface. Pass `custom` to `<AnimatePresence custom={...}>` whenever exit variants read dynamic state (e.g. `exitVelocityX`, `prefersReducedMotion`), add `keepMounted` and a stable `key` on any self-unmounting Base UI `*.Portal` or `*.Panel` inside `<AnimatePresence>` (animating `*.Popup` / `*.Backdrop` via `render={<m.div />}`), keep `<Dialog.Description>` outside `AnimatePresence mode="popLayout"`, and avoid `<m.*>` wrappers that carry no Motion props.
