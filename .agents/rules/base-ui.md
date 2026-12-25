---
trigger: model_decision
description: Base UI (@base-ui/react) documentation lookup, shared DialogBackdrop, and CSS-only transitions for accordions and tooltips.
---

# Base UI Guidelines

Subpath imports (`@base-ui/react/<primitive>`) and `keepMounted` on self-unmounting Base UI `*.Portal` / `*.Panel` components inside `<AnimatePresence>` (including `<Dialog.Portal>` / `<AlertDialog.Portal>`) are enforced by ESLint and `scripts/verify-gate.mjs`.

- **Verify official docs first:** Before adding or changing an unfamiliar Base UI primitive, check `https://base-ui.com/react/components/<component>.md` via `search_web` rather than extrapolating APIs from Radix UI.
- **Shared backdrop, scroll targets & descriptions:** Use `src/components/DialogBackdrop.tsx` inside `<Dialog.Portal keepMounted>` for modal and drawer backdrops, mark each `BaseDrawer` primary vertical scroll container with `data-drawer-scroll=""` so `onScrollCapture` ignores nested scroll wrappers (e.g. MDX `.table-container`), and keep `<Dialog.Description>` outside `AnimatePresence mode="popLayout"` so two description nodes never coexist in `aria-describedby`.
- **CSS-only disclosure & tooltips:**
  - Style `Tooltip` and `Accordion` transitions with pure CSS (`data-starting-style`, `data-ending-style`) rather than `motion/react` or `<AnimatePresence>`.
  - Configure `Accordion` with `<Accordion.Root multiple>` and `<Accordion.Panel keepMounted hiddenUntilFound>`, animating height via `h-(--accordion-panel-height)`.
