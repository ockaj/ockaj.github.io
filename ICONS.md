# Icons Specification

## Origin

**Soft Glass Duotone (Hybrid 1)** — custom UI and BPMN 2.0 badge icon set tailored to *The Precision Process Atelier* (`Outfit` 500/600 typography, `Libre Caslon Condensed` display headlines, obsidian `#0a0a0a` canvas, `#9b9cf2` accent, and Liquid Glass surfaces). Combines geometric rounded outlines and subtle translucent glass body fills with clean open directional arrows and chevrons. Official brand marks (GitHub, LinkedIn) stay outside this set.

## Rules

- **Canvas:** `viewBox="0 0 20 20"`, 1 unit = 1 display pixel at 20px; coordinates snap to 0.25–0.5 increments.
- **Live area & viewBox coverage:** Target consistent rendered bounding-box fill (including the `1.5px` stroke):
  - Full objects, containers, circles, and BPMN symbols: **80%–89%** of the `20×20` viewBox (`1.75` to `18.25` path bounds, ~`2.25` to `17.75` for rectangles/circles).
  - Compact directional symbols (arrows, chevrons, `x`, `plus`, `minus`): **53%–65%** of the viewBox (`4.5` to `15.5`).
- **Keyshape sizes:**
  - Square: `14×14` (`3` to `17`)
  - Portrait rect (document): `12×15` (`x: 4..16`, `y: 2.5..17.5`)
  - Landscape rect (mail, briefcase): `15×11` (`x: 2.5..17.5`, `y: 4.5..15.5`)
  - Circle: `r = 7.75` (`cx = 10, cy = 10`)
- **Optical center:** Centered by visual mass around `(10, 10)`.
- **Weight:** `stroke-width="1.5"` (`0.075W`) on every icon; never override `stroke-width` in CSS or component props.
- **Caps and corners:** `stroke-linecap="round"`, `stroke-linejoin="round"`. Outer container corner radius `r = 1.75`; inner detail corner radius `r = 1.25` (or `1.0` on tight insets).
- **Tones:**
  - Primary strokes: `stroke="currentColor"` (`fill="none"` on `<svg>`).
  - Secondary glass body fill: `fill="currentColor" fill-opacity="0.18"` on closed object bodies (documents, containers, drums, cards, badges, trays, main sparkle). Never stack two translucent fills on top of each other.
  - Small accent marks (secondary star in `sparkles`, solid dots): `fill="currentColor"` at full opacity.
- **Minimum gaps:** At least `1.5` units between parallel strokes or interior cut-outs so gaps remain open at `14px`–`16px`.
- **Directional arrows & chevrons:** Open strokes only (no filled arrowhead wedges) to stay crisp at `14px`–`16px` inside `LiquidGlassButton` pills.
- **Signature:** Translucent `18%` frosted glass body fill paired with `1.5px` round geometric strokes, echoing the Liquid Glass surface system.

## Sizes

Standard 4-step display scale (keep icons within the same toolbar or control group at the same size; beside text, size icons to ~1.1–1.25× the label font size):

- **`14px` (Compact):** Dense toolbars, toast dismiss, inline metadata, compact secondary pills, and CV tab badges (`text-xs` / `text-sm`).
- **`16px` (Default):** Primary `LiquidGlassButton` CTAs, drawer action pills, card action arrows, lightbox zoom/close controls (`size-11` circles), modal/drawer header actions and close buttons, and accordion chevrons.
- **`20px` (Feature / Inline BPMN):** Standalone feature icons in cards (`Skills`, avatar fallbacks), mobile navigation controls, inline `BpmnNodeBadge` (`size="inline"` for `text-base` eyebrows, `text-lg` subheadings, and toast), and `Icons.tsx` default size (1:1 with the `20×20` grid).
- **`22px → 28px` (`size-bpmn-heading`, Fluid Heading BPMN):** `BpmnNodeBadge` (`size="heading"`, `clamp(1.375rem, 2.6vw, 1.75rem)`) alongside fluid `text-headline-section` display headings (`Libre Caslon Condensed`) so icons scale smoothly with `clamp()` without thickening strokes past `2.1px`.
- **Explicit exception:** `32px` for centered loading spinners (`Loader2`).
- Gaps are verified at `20px` display size on dark contact sheets (`--dark`).

## Decisions

- **Open arrows instead of duotone wedges:** Tested filled triangular arrowheads (`22%`) and dropped them because open arrows read cleaner next to `Outfit` labels in `LiquidGlassButton` pills.
- **`18%` glass fill instead of `30%`–`40%` Classic Duo:** On `#0a0a0a` obsidian and `#141414` glass surfaces, `18%` reads like frosted glass without overpowering `1.5px` strokes or muddying `filled` (`#9b9cf2`) buttons.
- **Source SVGs in `src/icons/` + inline React components in `src/components/Icons.tsx` & `src/components/Bpmn/BpmnNodeBadge.tsx`:** Keeps standalone `.svg` files for contact-sheet verification (`sheet.mjs`) while inlining SVG markup directly in React with zero bundler plugin overhead, zero icon-font downloads, and full `currentColor` support.
- **BPMN 2.0 semantic weights:** `bpmn-end-event-none` uses `stroke-width="2.5"` to preserve the standard BPMN 2.0 bold end-event ring; dense inner markers (`bpmn-subprocess-collapsed`, `bpmn-intermediate-event-catch-message`, `bpmn-user-task`, `bpmn-script-task`) step down to `1.15–1.35` inside the container so gaps stay open at `20px`.
- **Solid brand marks optical step-down (`14px`):** Full-bleed solid external brand marks (`GitHub`, `X` in `ContactSection.tsx`) render at `14px` (`size-3.5`) beside `text-sm` labels to optically balance open-stroke `16px` directional arrows (`53%–65%` box fill).
- **Leading-icon placement:** Semantic and action icons lead before the label (`pill-icon-start` on `LiquidGlassButton` pills; left-aligned rows in `MobileMenu`). Trailing icons are reserved for external-link indicators (`ArrowUpRight`), in-app drawer disclosure (`ChevronRight`), and pull-down expanders (`ChevronDown`).
- **Optical vertical centering:** Bottom-heavy glyphs (`download`, `book-open`) are shifted upward by `0.5` viewBox units so their visual mass centers at `(10, 10)` inside circular toolbar buttons.

## Neighbors

Render new icons beside `file-text`, `database`, and `sparkles` on a dark 20px contact sheet.
