---
trigger: model_decision
description: UI primitives (LiquidGlassButton, InteractiveGlass, StaticGlass, Tabs). Use when creating or modifying buttons, cards, containers, tabs, badges, or clickable UI surfaces.
---

# LiquidGlass Primitives & Guidelines

Tactile glass design system providing responsive physical feedback, specular highlight glows, 2D magnetic pull, spring scale bloom, and smooth sliding tabs.

---

## 1. Export Architecture & Component Selection

Import named exports directly from `src/components/LiquidGlass/`.

### Component Primitives

| Component | Path | Use Case | Physics & Motion |
|---|---|---|---|
| `InteractiveGlass` | `src/components/LiquidGlass/Glass` | Cards, landmark containers, clickable surfaces (`CaseStudyCard`, `JournalEntry`, `FaqItem`, `ProcessDesktopCard`, `Skills` badges) | Dynamic desktop physics (2D magnetic pull, clamped specular glow, resting 1.0x scale, hold expansion, and dual-stage physical recoil) and mobile touch handling. |
| `StaticGlass` | `src/components/LiquidGlass/StaticGlass` | Non-interactive containers, toolbars, controls, layout shells (`ProcessMobileControls`) | Zero physics overhead. Stripped of motion listeners and spring calculations for optimal performance. |
| `LiquidGlassButton` | `src/components/LiquidGlass/Button` | Tactile interactive buttons and anchor links | Pre-configured `InteractiveGlass` with `as={href ? "a" : "button"}`, resting 1.0x scale, hold-expansion physics, magnetic pull, and keyboard accessibility. |
| `Tabs`, `Tab` | `src/components/LiquidGlass/Tabs` | Segmented controls, filter bars, view switchers | Sliding highlight pill with spring physics, 2 variants (`"capsule"` and `"segmented"`), and keyboard navigation. |
| `DraggableTabs`, `DraggableTab` | `src/components/LiquidGlass/DraggableTabs` | Top navigation bars with interactive draggable pill (`Navbar`) | Extends `Tabs`/`Tab` behavior with pointer-draggable active highlight pill and rubber-band overscroll on desktop. |

### Anti-Patterns and Prohibitions

| Prohibited Pattern | Required Pattern | Reason |
|---|---|---|
| `<button className="...">` | `<LiquidGlassButton>` | Standard buttons lack physical spring recoil and magnetic feedback. |
| `<a href="..." className="...">` (CTA) | `<LiquidGlassButton href="...">` | CTAs require consistent glass styling and keyboard accessibility. |
| `<div className="... rounded-2xl border ...">` (Card) | `<InteractiveGlass as="article">` | Cards require kinetic 2D spring response and specular highlight edges. |
| `<div className="... border ...">` (Toolbar) | `<StaticGlass>` | Glass toolbars require unified blur, depth, and inset borders. |
| Custom tab buttons | `<Tabs>` and `<Tab>` | Tabs require shared spring-animated highlight pills. |

---

## 2. Rules & Constraints

1. **Explicit Primitive Selection**:
   - Replace standard HTML `<button>` elements with `LiquidGlassButton` for standalone buttons and links.
   - Replace standard card `<div>` elements with `InteractiveGlass` for clickable cards and interactive surfaces.
   - Use `StaticGlass` for layout shells, fixed toolbars, and non-interactive containers.
   - Use `Tabs` and `Tab` for segmented controls, filter bars, and view switchers.
2. **Named Imports**:
   - Use named imports from each primitive's module:
     `import { InteractiveGlass } from "../LiquidGlass/Glass";`
     `import { LiquidGlassButton } from "../LiquidGlass/Button";`
   - Avoid namespace-style access (`LiquidGlass.Button`).
3. **Props Allocation & Surface Variants**:
   - Reserve physics props (`springScale`, `magnetic`, `magneticStrength`) for `InteractiveGlass` and `LiquidGlassButton`.
   - On `InteractiveGlass`, use the `as` prop (`"div"`, `"button"`, `"a"`, `"article"`, `"span"`) to ensure semantic HTML; on `StaticGlass`, use `"div"` or `"span"`.
   - Use `roundedClass` (e.g. `rounded-2xl`, `rounded-full`, `rounded-xl`, `rounded-lg`) to specify border curvature.
   - On `InteractiveGlass` and `StaticGlass` (glass cards/surfaces), use `variant?: "regular" | "clear"` (omitted = default obsidian glass, `"regular"` = heavily frosted 16px blur, `"clear"` = ultra-clear 0.5px blur for media backdrops) and optional `tint?: string` (tints the glass surface via `color-mix`).
   - On `LiquidGlassButton`, use `variant?: "glass" | "tinted" | "filled"` (default `"glass"`) and optional `tint?: string` (defaults to `hsl(var(--accent))` on `"tinted"`/`"filled"`; on `"glass"`, tints the label color while keeping clear glass).
4. **Tabs Variants**:
   - Use `variant="capsule"` (default) for floating stadium pill navigation bars and modals (`rounded-full`).
   - Use `variant="segmented"` for segmented controls and card selectors. Follow concentric geometry ($R_{\text{inner}} = R_{\text{outer}} - \text{padding}$, e.g. outer `rounded-xl` with `p-1` padding and inner `rounded-lg`) with dynamic scale-compensated `borderRadius` on the highlight pill.
5. **Border Geometry & Chromatic Dispersion**:
   - Use inset box shadows instead of external 1px border strokes across glass elements.
   - Glass surfaces employ dual-vertical (12 & 6 o'clock) specular rims: key light on top (`inset 0 1px ...`) and ground bounce reflection on bottom (`inset 0 -1px ...`).
   - Glass surfaces and active highlight pills include vertical prismatic chromatic dispersion margins:
     `inset 0 1.5px 2px -0.5px var(--color-dispersion-cyan)`
     `inset 0 -1.5px 2px -0.5px var(--color-dispersion-amber)`
   - Flat inactive tab highlights use inset borders (`box-shadow: inset 0 0 0 1px ...`) without CSS borders.
6. **Non-Reconciling Specular Rim Sheen & Hold Physics**:
   - Use `useTransform` with MotionValue inputs to interpolate reactive inset specular box shadows directly without React component re-renders or compiler bailouts.
   - Pointer tracking updates MotionValues directly without dispatching React component state on pointer move.
   - Clamped sheen coordinates (`normX` and `normY` clamp to $\pm 0.65$ on hold/drag with $0.75\text{px}$ multiplier via `computeReactiveSheenBoxShadow`) prevent rim mask blowout.
   - Resting scale remains 1.0x. Scale expansion triggers strictly on pointer hold or touch drag via `computeGlassBaseScale` and `computeAnisotropicStretch`.
   - Dual-stage physical springs (`glassPress`/`glassRelease` for mouse, `glassTouchPress`/`glassTouchRelease` for touch) deliver tactile physical feedback.
   - The specular highlight renders as a reactive inset bevel (`.liquid-glass-specular-bevel`) that shifts toward the cursor angle without any mask-composite exclude stencil cuts, rubber gaskets, or interior surface blobs.
   - Glass containers declare `isolation: isolate` (via Tailwind `isolate`) to bound visual blending to the element.
7. **Optical Pill Padding**:
   - Use `p-optical-pill-*` (defined in `src/index.css`) for primary `rounded-full` `LiquidGlassButton` CTAs.
   - Use `p-optical-compact-*` for secondary `rounded-full` utility buttons (`Footer`, `FaqItem` action links, `ProcessDesktopControls`).
   - Add `pill-icon-start` or `pill-icon-end` (or `-0.5` on `sm` pills) whenever a UI icon sits at that edge of a pill button.
   - Keep explicit `size-*` or `h-*` classes on icon-only buttons, height-matched pills (`InteractiveCvView` contact pills, `LightboxControls` zoom reset), and `rounded-lg` `Tabs` (`ProcessCardHeader`).
8. **Layering, Outer Shadows & No Redundant Nested Blur**:
   - Apply `--mask-vertical-rim` exclusively to rim-only layers (`::after` or `InnerBorderOverlay`), never on elements that also paint a `background` fill.
   - Place outer elevation shadows (`shadow-glass`) on the root glass element (`<Tag>`), never on child overlay spans clipped by `overflow-hidden`.
   - Omit `backdrop-blur-*` on nested controls sitting over solid or high-opacity color surfaces (`bg-surface/85`+, solid fills) inside an already isolated/blurred glass parent — the blur is visually imperceptible and wastes GPU passes. Keep `backdrop-blur-*` only when the surface floats over translucent or dynamic content (e.g. page backdrop or diagram canvas).
