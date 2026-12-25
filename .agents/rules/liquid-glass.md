---
trigger: model_decision
description: LiquidGlass primitive selection, internal physics module layout, optical pill padding, concentric corner geometry, and blur layering.
---

# LiquidGlass Guidelines

Import primitives directly from `src/components/LiquidGlass/{Glass,Button,StaticGlass,Tabs,DraggableTabs}` (enforced by `eslint/boundaries.js`).

- **Primitive selection:**
  - `LiquidGlassButton` — standalone buttons and CTA anchor links.
  - `InteractiveGlass` — clickable cards and tactile surfaces (`as="article" | "button" | "a" | "div" | "span"`).
  - `StaticGlass` — non-interactive containers, toolbars, and layout shells (zero physics overhead).
  - `Tabs` / `Tab` — segmented controls and view switchers (`variant="capsule"` for floating stadium pills; `variant="segmented"` for card selectors). Use `DraggableTabs` for draggable horizontal pills.
- **Internal module split:** Keep pure physics/math in `internal/{glassGestureEngine,tabScaleMath,tabDragPhysics}.ts`, store coordination in `internal/liquidGlassStore.ts`, explicit static vs draggable tab buttons in `internal/{StaticTabButton,DraggableTabButton,tabButtonShared}`, and plain-HTML reduced/static renderers (`LiquidGlassDesktopReduced`, `LiquidGlassMobileStatic`) with zero `MotionValue`s when gestures and ripples are disabled. Gate spring/sheen writes on enabled flags (`effectiveMagnetic`, `effectiveSpringScale`, `enableSheen`) so disabled effects cost zero ticks.
- **Concentric corner geometry:** For nested controls (`variant="segmented"`), keep $R_{\text{inner}} = R_{\text{outer}} - \text{padding}$ (e.g. outer `rounded-xl` + `p-1` + inner `rounded-lg`).
- **Optical pill padding:** Use `p-optical-pill-*` on primary `rounded-full` `LiquidGlassButton` CTAs and `p-optical-compact-*` on secondary utility pills; add `pill-icon-start` / `pill-icon-end` when an icon sits at the pill edge. Keep explicit `size-*` / `h-*` on icon-only buttons and height-matched controls.
- **Layering & blur restraint:**
  - Place outer elevation shadows (`shadow-glass`) on the root glass element so `overflow-hidden` keeps shadows intact.
  - Apply `--mask-vertical-rim` exclusively to rim-only layers (`::after` or `InnerBorderOverlay`) rather than elements painting a `background` fill.
  - Skip `backdrop-blur-*` on nested controls over high-opacity surfaces (`bg-surface/85`+) inside an already blurred glass parent.
- **Surface states & accessibility fallbacks:**
  - Always attach `.liquid-glass-btn-glass` to `variant="glass"` buttons (tint label color is scoped via `[data-glass-tint]`), and keep its `300ms ease-out` rest/hover/active/disabled tint transitions synced with `InnerBorderOverlay` so states remain visible when `prefers-reduced-motion` disables spring scale.
  - Preserve `prefers-reduced-transparency`, `:root[data-gpu="software"]`, and `prefers-contrast: more` solid/stroke/no-blur fallbacks across all glass variants — matching `:hover` / `:hover:active` button specificity and covering responsive `md:backdrop-blur-*` utilities — and clear `.liquid-glass-clear` `text-shadow` under reduced transparency.
