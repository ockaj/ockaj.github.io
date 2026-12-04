---
trigger: model_decision
description: Custom Precision Duotone UI icons via src/components/Icons.tsx (spec in ICONS.md) and brand logos via inline SVG paths. Use when adding or modifying icons, SVGs, or brand logos in UI components.
---

# Icon Library

The project uses a bespoke **Soft Glass Duotone** UI icon set defined in [`ICONS.md`](../../ICONS.md), stored as source SVGs in `src/icons/` and exported as inline React components from `src/components/Icons.tsx`. Official brand logos remain inlined SVG path strings. Do not introduce external icon packages.

## Rules
- Import standard UI icons from `src/components/Icons.tsx` (matching the 20×20 grid, 1.5px stroke, and `18%` glass duotone rules in `ICONS.md`).
- When adding a new UI icon, follow `ICONS.md`, save its SVG in `src/icons/<object-name>.svg`, verify on a dark 20px contact sheet, and export its component from `src/components/Icons.tsx`.
- Never override `strokeWidth` via CSS or component props; stroke weight is calibrated to the `viewBox="0 0 20 20"` grid.
- Follow the 4-step icon sizing scale in `ICONS.md`: `14px` (compact/toolbar/tab badge), `16px` (default CTA/modal actions/close), `20px` (feature/nav/inline BPMN), and fluid `22px → 28px` (`size-bpmn-heading` for section H2 BPMN badges), with `32px` (spinner) as the sole exception.
- Use inlined SVG path strings inside `<svg>` elements for official brand logos (e.g. GitHub, LinkedIn).
- Render BPMN 2.0 section/toast badges through `BpmnNodeBadge` (`src/components/Bpmn/BpmnNodeBadge.tsx`) using the matching `src/icons/bpmn-*.svg` Soft Glass Duotone glyphs.

## Examples
- Standard UI icon and brand logo usage:
  ```typescript
  import { ArrowUpRight } from "./Icons";

  const GITHUB_PATH = "M12 0C5.37 0...";

  <ArrowUpRight size={16} />
  <svg viewBox="0 0 24 24"><path d={GITHUB_PATH} /></svg>
  ```
