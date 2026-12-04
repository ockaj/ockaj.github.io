---
trigger: model_decision
description: Non-enforced architectural judgment calls for code splitting, scroll restoration, Boneyard skeletons, and translation safety.
---

# Architecture Decisions

Mechanical invariants (layering, feature boundaries, browser API seams, React 19 primitives, error handling, security) are enforced by `eslint/boundaries.js`, `eslint/feature-boundaries.json`, and `scripts/verify-gate.mjs`. Keep only the following judgment calls in mind:

- **No micro-splitting inside lazy sections:** Keep feature drawers and dialogs (`CaseStudyDrawer`, `JournalDrawer`, `ProcessLightbox`) bundled inside their parent section chunk (< 26 kB brotli) to avoid extra network round-trips on slow mobile connections.
- **Frame 1 layout stability:** Keep `Hero`, `ContactSection`, and `Aurora` statically imported in `src/App.tsx`, keep `src/bones/registry.ts` imported in `src/main.tsx`, and keep `window.history.scrollRestoration = "manual"` + `html { scroll-behavior: auto; }` to prevent reload scroll races and CLS.
- **Narrow Zustand selectors:** Subscribe landmark sections to narrow derived selectors so opening/closing modals does not cascade re-renders across sections.
- **Browser translation safety:** Mark complex interactive SVG diagrams and badges with `className="notranslate"` and `translate="no"`.
- **Breakpoint alignment:** Match `useIsMobile()` (`768px`) with `md:` and `useIsDesktop()` (`1024px`) with `lg:` Tailwind prefixes.
- **Register new feature modules:** When adding or removing files under a feature directory in `src/components/`, update `eslint/feature-boundaries.json`.
