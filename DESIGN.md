---
name: Ondrej Michal Očkaj | Portfolio
description: Business analysis and process optimization portfolio showcasing BPMN 2.0 architectures and enterprise modeling.
colors:
  primary: "hsl(244 75% 76%)"
  primary-pill-flat: "rgba(122, 123, 191, 0.13)"
  primary-pill-active: "rgba(122, 123, 191, 0.08)"
  selection: "rgba(102, 103, 171, 0.3)"
  dispersion-cyan: "oklch(85% 0.12 215 / 0.08)"
  dispersion-amber: "oklch(85% 0.14 75 / 0.06)"
  neutral-bg: "hsl(0 0% 4%)"
  neutral-surface: "hsl(0 0% 8%)"
  neutral-text: "hsl(0 0% 96%)"
  neutral-muted: "hsl(0 0% 80%)"
  neutral-stroke: "hsl(0 0% 12%)"
typography:
  display:
    fontFamily: "Libre Caslon Condensed, Georgia, serif"
    fontSize: "clamp(3.5rem, 8vw, 6.0rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Libre Caslon Condensed, Georgia, serif"
    fontSize: "clamp(1.625rem, 4.5vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Outfit, sans-serif"
    fontSize: "clamp(1.5rem, 2.4vw, 1.875rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  metrics:
    fontFamily: "Libre Caslon Condensed, Georgia, serif"
    fontSize: "clamp(1.25rem, 2vw, 1.875rem)"
    fontWeight: 400
    lineHeight: 1.0
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Outfit, sans-serif"
    fontSize: "clamp(0.875rem, 1.5vw, 1rem)"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "Outfit, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.05em"
  footnote:
    fontFamily: "Outfit, sans-serif"
    fontSize: "clamp(0.75rem, 1.2vw, 0.8125rem)"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.05em"
  caption:
    fontFamily: "Outfit, sans-serif"
    fontSize: "clamp(0.6875rem, 1vw, 0.75rem)"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.02em"
rounded:
  xs: "2px"
  scrollbar: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  panel-inner: "10px"
  xl: "12px"
  "2xl": "16px"
  "3xl": "24px"
  journal: "28px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  "2xl": "48px"
components:
  button-primary:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral-bg}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
  tab-pill:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "6px 16px"
  tab-pill-active:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.full}"
    padding: "6px 16px"
  card-interactive:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: "24px"
  card-static:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "20px"
  bpmn-badge:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "3px 10px"
  navbar-capsule:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "6px 16px"
---

# Design System: Ondrej Michal Očkaj | Portfolio

<!-- impeccable:design-map -->
Name: Ondrej Michal Očkaj | Portfolio
Colors: primary: primary hsl(244 75% 76%); neutral: neutral-bg hsl(0 0% 4%); primary: primary-pill-flat rgba(122, 123, 191, 0.13); primary: primary-pill-active rgba(122, 123, 191, 0.08); primary: selection rgba(102, 103, 171, 0.3); neutral: neutral-surface hsl(0 0% 8%) (+5 more in the sidecar)
Fonts: Libre Caslon Condensed (display, headline, metrics); Outfit (title, body, label, footnote, caption)
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 32px, 2xl 48px
Radius: xs 2px, scrollbar 3px, sm 4px, md 6px, lg 8px, panel-inner 10px, xl 12px, 2xl 16px, 3xl 24px, journal 28px, full 9999px
North Star: "The Precision Process Atelier"
Elevation:
- LiquidGlass Flat (INNER_GLASS_STYLE): inset 0 1px 1px rgba(255, 255, 255, 0.24), inset 0 -1px 1px rgba(255, 255, 255, 0.05), inset 0 4px 8px rgba(255, 255, 255, 0.03), inset 0 1.5px 2px -0.5px var(--color-dispersion-cyan), inset 0 -1.5px 2px -0.5px var(--color-dispersion-amber)
- Highlight Pill Active / Flat: .highlight-pill (.navbar-highlight-flat rgba(122, 123, 191, 0.13), .navbar-highlight-active rgba(122, 123, 191, 0.08))
- Glass Edge Shadow: --shadow-glass: 1.5px 0 0 -0.5px rgb(0 0 0 / 0.06), -1.5px 0 0 -0.5px rgb(0 0 0 / 0.06)
- Drawer Structural Shadow: --shadow-drawer: 0 12px 40px rgb(0 0 0 / 0.38)
- Accent Glow: --shadow-glow-accent: 0 0 10px hsla(var(--accent), 0.8)
- Text Legibility Shadows: --text-shadow-scrim (`0 1px 2px rgb(0 0 0 / 0.65)` for unbacked/scrim text over bright canvases), --text-shadow-glass (`0 1px 2px rgb(0 0 0 / 0.45)` for `.liquid-glass-clear`, reset to `none` under reduced transparency & high contrast)
- The Specular Illumination Rule.
- The Prismatic Dispersion Rule.
- The Inset Border Rule.
- The Transparency Fallback Rule.
Don't:
- Don't create raw HTML `<button>` or unstyled `<div>` cards for interactive UI.
- Don't use pure pitch black (`#000000`) for dark backgrounds; preserve the obsidian baseline (`#0a0a0a`).
- Don't apply opaque heavy black drop shadows; express depth through translucency and inner specular highlights.
- Don't import removed facade components; import explicit primitives from `src/components/LiquidGlass/`.
- Don't use generic SaaS warm beige or creamy palettes that conflict with the analytical process theme.
- Don't decorate layouts with cartoon illustrations, skeuomorphic noise textures, decorative status dots, or repetitive uppercase eyebrows.
- Don't use monospace (`font-mono`) for UI metadata, labels, or badges; reserve monospace exclusively for Markdown code blocks (`.markdown-prose code` / `pre`) and the ASCII tulip easter egg (`TulipAsciiPlayer.tsx`).
- Don't introduce arbitrary Tailwind values (such as `w-[320px]` or `bottom-[-20vh]`); define reusable theme tokens or `@utility` rules in `src/index.css`.
Do:
- Do build standalone buttons, cards, containers, and tabs with LiquidGlass primitives; pass `blur={false}` on `StaticGlass` / `LiquidGlassButton` inside opaque modals/drawers (`bg-surface/85`+) or nested inside an already-blurred glass card.
- Do build grouped toolbars (`LightboxControls`, `ProcessMobileControls`, mobile `Navbar`) as one shared outer glass capsule with `LiquidGlassButton variant="toolbar"` inner controls.
- Do use `InteractiveGlass` for clickable cards and `StaticGlass` for non-interactive containers.
- Do use the `xs:` (`--breakpoint-xs: 22.5rem` / `360px` in `src/index.css`) theme breakpoint for narrow `320–359px` reflow adjustments instead of arbitrary `min-[...]` queries.
- Do size mobile horizontal `segmented-tabs` uniformly as full-width `grid w-full grid-cols-2` bars with `DraggableTabs` and `.segmented-tab-item` (`h-8` / 32px inner tabs inside a `40px` outer track with `p-1`, `px-6` mobile padding, `before:-inset-y-1.5` for a 44px WCAG touch target, `md:toolbar-item-h md:px-4` on desktop). Use `DraggableTabs` by default for horizontal tabs and `Tabs` for vertical stacks.
- Do unify keyboard focus rings on `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60` — paired with `focus-visible:ring-offset-2 focus-visible:ring-offset-bg` (or `ring-offset-surface` on cards) for standalone controls, and `focus-visible:ring-inset` for controls nested inside capsules, tab tracks, or viewport-edge canvases.
- Do use `toolbar-solo-size` (`--toolbar-h`: 52px mobile / 40px desktop) for solo circular controls paired beside a `toolbar-h` capsule (e.g., `LightboxControls` close button next to the zoom capsule) so sibling heights align; standalone modal/drawer close buttons use `control-size` (44px mobile / 40px desktop).
- Do use concentric radii for nested rounded containers (cards, modals, drawers, media frames, segmented controls): `R_inner = max(0, R_outer - padding)` (e.g., `rounded-xl` 12px + `p-1` 4px → `rounded-lg` 8px; `rounded-3xl` 24px + `p-3` 12px → `rounded-xl` 12px).
- (+5 more)
Map: .agents/rules/liquid-glass.md
Map: src/utils/springConfig.ts
Map: src/components/LiquidGlass/
Map: src/index.css
Full: .impeccable/design-full.md (read a section when you need its detail)
