# Icons Specification

## Origin

**Soft Glass Duotone (Hybrid 1)** — custom UI icon set tailored to *The Precision Process Atelier* (`Outfit` 500/600 typography, `Libre Caslon Condensed` display headlines, obsidian `#0a0a0a` canvas, `#9b9cf2` accent, and Liquid Glass surfaces). Combines geometric rounded outlines and subtle translucent glass body fills with clean open directional arrows and chevrons. Official brand marks (GitHub, LinkedIn) and BPMN 2.0 notation glyphs (`src/styles/bpmn-icons.css`) stay outside this set.

## Rules

- **Canvas:** `viewBox="0 0 20 20"`, 1 unit = 1 display pixel at 20px; coordinates snap to 0.25–0.5 increments.
- **Live area:** `2.5` to `17.5` (`15×15`, 75%–80% of canvas); pointed tips and diagonal corners may extend to `2.0` / `18.0` for optical balance.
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

- Primary UI sizes: `14px`–`20px` (buttons `16px`, Skills cards `20px`, modal controls `14px`–`16px`, toast/close `16px`).
- Micro badges (`10px`–`11px` in CV modal tabs) and `32px` loading spinner reuse the `20×20` geometry cleanly without fine interior clutter.
- Gaps are verified at `20px` display size on dark contact sheets (`--dark`).

## Decisions

- **Open arrows instead of duotone wedges:** Tested filled triangular arrowheads (`22%`) and dropped them because open arrows read cleaner next to `Outfit` labels in `LiquidGlassButton` pills.
- **`18%` glass fill instead of `30%`–`40%` Classic Duo:** On `#0a0a0a` obsidian and `#141414` glass surfaces, `18%` reads like frosted glass without overpowering `1.5px` strokes or muddying `filled` (`#9b9cf2`) buttons.
- **Source SVGs in `src/icons/` + inline React components in `src/components/Icons.tsx`:** Keeps standalone `.svg` files for contact-sheet verification (`sheet.mjs`) while inlining SVG markup directly in React with zero bundler plugin overhead and full `currentColor` support.

## Neighbors

Render new icons beside `file-text`, `database`, and `sparkles` on a dark 20px contact sheet.
