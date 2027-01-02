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
- **Concentric corner geometry:** Follow the `DESIGN.md` concentric radii rule (`R_inner = max(0, R_outer - padding)`) on all nested rounded containers, including `variant="segmented"` (`rounded-xl` + `p-1` → `rounded-lg`) and `MobileMenu` (`rounded-3xl` + `p-3` → `rounded-xl`).
- **Optical pill padding:** Use `p-optical-pill-*` on primary `rounded-full` `LiquidGlassButton` CTAs and `p-optical-compact-*` on secondary utility pills; add `pill-icon-start` / `pill-icon-end` when an icon sits at the pill edge. Keep explicit `size-*` / `h-*` on icon-only buttons and height-matched controls.
- **Layering, blur restraint & shared-glass toolbars:**
  - Place outer elevation shadows (`shadow-glass`) on the root glass element so `overflow-hidden` keeps shadows intact.
  - Apply `--mask-vertical-rim` exclusively to rim-only layers (`::after` or `InnerBorderOverlay`) rather than elements painting a `background` fill.
  - Pass `blur={false}` to every `StaticGlass`, `InteractiveGlass`, and `LiquidGlassButton` rendered inside an opaque/high-opacity modal, drawer, or canvas (`bg-surface/85`+, `bg-white`, e.g., `InteractiveCvView`, `CaseStudyDrawer`, `BaseDrawer`, `PdfViewerModal`, `BpmnOverlay`, `ProcessVariantStage`) or nested inside an already-blurred glass parent (e.g., `FaqItem`), preserving specular rims and spring physics with zero redundant GPU `backdrop-blur` passes. Keep `.liquid-glass-no-blur` after all `.liquid-glass-*` surface variants in `src/index.css` so `blur={false}` wins the cascade, and verify no nested or opaque-surface blur against the built app with `npx playwright test e2e/glass-blur.spec.ts`.
  - Build grouped toolbars (`LightboxControls`, `ProcessMobileControls`) as a single outer `InteractiveGlass` (`role="group" springScale`) capsule with `LiquidGlassButton variant="toolbar"` inner controls (bezel-less at rest, instant hover/active/`aria-pressed` fill, group-level spring physics, zero nested blur or rest rim), paired with `handleToolbarKeyDown` on the `role="toolbar"` bar; use standalone `LiquidGlassButton` (`variant="elevated"` when dark-tinted over bright canvases) for isolated solo actions.
  - Use `variant="clear"` (dark feathered backing + low blur) for standalone floating glass controls over bright or white canvases outside an already-blurred glass parent.
- **Surface states & accessibility fallbacks:**
  - Always attach `.liquid-glass-btn-glass` to `variant="glass"` buttons (tint label color is scoped via `[data-glass-tint]`), and keep its `300ms ease-out` rest/hover/active/disabled tint transitions synced with `InnerBorderOverlay` so states remain visible when `prefers-reduced-motion` disables spring scale.
  - Preserve `prefers-reduced-transparency`, `:root[data-gpu="software"]`, and `prefers-contrast: more` solid/stroke/no-blur fallbacks across all glass variants — matching `:hover` / `:hover:active` button specificity and covering responsive `md:backdrop-blur-*` utilities — and clear `.liquid-glass-clear` `text-shadow` under reduced transparency.
