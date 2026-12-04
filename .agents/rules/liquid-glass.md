---
trigger: model_decision
description: LiquidGlass primitive selection, optical pill padding, concentric corner geometry, and blur layering.
---

# LiquidGlass Guidelines

Import primitives directly from `src/components/LiquidGlass/{Glass,Button,StaticGlass,Tabs,DraggableTabs}` (enforced by `eslint/boundaries.js`).

- **Primitive selection:**
  - `LiquidGlassButton` — standalone buttons and CTA anchor links (instead of raw `<button>` or styled CTA `<a>`).
  - `InteractiveGlass` — clickable cards and tactile surfaces (`as="article" | "button" | "a" | "div" | "span"`).
  - `StaticGlass` — non-interactive containers, toolbars, and layout shells (zero physics overhead).
  - `Tabs` / `Tab` — segmented controls and view switchers (`variant="capsule"` for floating stadium pills; `variant="segmented"` for card selectors). Use `DraggableTabs` for draggable top nav pills.
- **Concentric corner geometry:** For nested controls (`variant="segmented"`), keep $R_{\text{inner}} = R_{\text{outer}} - \text{padding}$ (e.g. outer `rounded-xl` + `p-1` + inner `rounded-lg`).
- **Optical pill padding:** Use `p-optical-pill-*` on primary `rounded-full` `LiquidGlassButton` CTAs and `p-optical-compact-*` on secondary utility pills; add `pill-icon-start` / `pill-icon-end` when an icon sits at the pill edge. Keep explicit `size-*` / `h-*` on icon-only buttons and height-matched controls.
- **Layering & blur restraint:**
  - Place outer elevation shadows (`shadow-glass`) on the root glass element, never on child overlays clipped by `overflow-hidden`.
  - Apply `--mask-vertical-rim` only to rim-only layers (`::after` or `InnerBorderOverlay`), never on elements that paint a `background` fill.
  - Omit `backdrop-blur-*` on nested controls over high-opacity surfaces (`bg-surface/85`+) inside an already blurred glass parent.
