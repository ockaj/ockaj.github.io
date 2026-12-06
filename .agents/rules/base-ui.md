---
trigger: model_decision
description: Base UI (@base-ui/react) documentation lookup, shared DialogBackdrop, and CSS-only transitions for accordions and tooltips.
---

# Base UI Guidelines

Subpath imports (`@base-ui/react/<primitive>`) and `<Dialog.Portal keepMounted>` are enforced by ESLint and `scripts/verify-gate.mjs`.

- **Verify official docs first:** Before adding or changing an unfamiliar Base UI primitive, check `https://base-ui.com/react/components/<component>.md` via `search_web` rather than extrapolating APIs from Radix UI.
- **Shared backdrop:** Use `src/components/DialogBackdrop.tsx` inside `<Dialog.Portal keepMounted>` for modal and drawer backdrops.
- **CSS-only disclosure & tooltips:**
  - Style `Tooltip` and `Accordion` transitions with pure CSS (`data-starting-style`, `data-ending-style`) rather than `motion/react` or `<AnimatePresence>`.
  - Configure `Accordion` with `<Accordion.Root multiple>` and `<Accordion.Panel keepMounted hiddenUntilFound>`, animating height via `h-(--accordion-panel-height)`.
