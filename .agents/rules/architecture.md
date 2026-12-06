---
trigger: model_decision
description: Architectural conventions for sections, shared dialogs, code splitting, scroll restoration, Boneyard skeletons, and translation safety.
---

# Architecture Decisions

Mechanical invariants (layering, feature boundaries, browser API seams, React 19 primitives, error handling, security) are enforced by `eslint/boundaries.js`, `eslint/feature-boundaries.json`, and `scripts/verify-gate.mjs`. Apply these judgment calls:

- **Single-source sections:** Define landmark section IDs and primary nav links in `src/constants/sections.ts` (`SECTION_IDS`, `PRIMARY_NAV_LINKS`) so navigation, scrollspy, and dynamic favicons stay in sync.
- **Shared modal backdrop:** Reuse `src/components/DialogBackdrop.tsx` across Base UI dialogs and drawers.
- **Section chunk colocation:** Bundle feature drawers and dialogs (`CaseStudyDrawer`, `JournalDrawer`, `ProcessLightbox`) inside their parent section chunk (< 26 kB brotli) to avoid extra network round-trips on mobile.
- **Frame 1 layout stability:** Keep `Hero`, `ContactSection`, and `Aurora` statically imported in `src/App.tsx`, keep `src/bones/registry.ts` imported in `src/main.tsx`, and keep `window.history.scrollRestoration = "manual"` + `html { scroll-behavior: auto; }` to prevent reload scroll races and CLS.
- **Narrow Zustand selectors:** Subscribe landmark sections and overlays (e.g. `AuroraLayer`) to narrow derived selectors so modal state changes stay isolated.
- **Network-aware preloading:** Gate idle chunk/asset preloads behind `!isConnectionConstrained()` (`src/utils/connection.ts`) and defer mounting heavy modals until user intent.
- **Browser translation safety:** Mark interactive SVG diagrams and badges with `className="notranslate"` and `translate="no"`.
- **Breakpoint alignment:** Match `useIsMobile()` (`768px`) with `md:` and `useIsDesktop()` (`1024px`) with `lg:` Tailwind prefixes.
- **Feature boundary registry:** Update `eslint/feature-boundaries.json` whenever adding or removing files under `src/components/<Feature>/`.
