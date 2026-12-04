---
trigger: model_decision
description: Base UI (@base-ui/react) documentation lookup and CSS-only transition policy for accordions and tooltips.
---

# Base UI Guidelines

Subpath imports (`@base-ui/react/<primitive>`) and `<Dialog.Portal keepMounted>` are enforced by ESLint and `scripts/verify-gate.mjs`.

- **Verify official docs first:** Before adding or changing an unfamiliar Base UI primitive, check `https://base-ui.com/react/components/<component>.md` via `search_web` rather than extrapolating APIs from Radix UI.
- **CSS-only disclosure & tooltips:**
  - Use pure CSS transitions (`data-starting-style`, `data-ending-style`) for `Tooltip` and `Accordion` — do not wrap them in `motion/react` or `<AnimatePresence>`.
  - Configure `Accordion` with `<Accordion.Root multiple>` and `<Accordion.Panel keepMounted hiddenUntilFound>`, animating height via `h-(--accordion-panel-height)`.
