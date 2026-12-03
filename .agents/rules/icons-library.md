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
- Use inlined SVG path strings inside `<svg>` elements for official brand logos (e.g. GitHub, LinkedIn) and keep BPMN 2.0 notation glyphs in `src/styles/bpmn-icons.css`.

## Examples
- Standard UI icon and brand logo usage:
  ```typescript
  import { ArrowUpRight } from "./Icons";

  const GITHUB_PATH = "M12 0C5.37 0...";

  <ArrowUpRight size={16} />
  <svg viewBox="0 0 24 24"><path d={GITHUB_PATH} /></svg>
  ```
