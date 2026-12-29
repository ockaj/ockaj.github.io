---
trigger: model_decision
description: Writing, editing, or auditing Vitest unit tests and Playwright E2E specs: high-signal targets for this portfolio and low-value tests to omit or delete.
---

# Testing Discipline

Mechanical test structure (`describe`/`it`, no `.only`/`.skip`, boundary coverage) is enforced by `scripts/verify-gate.mjs`. Apply these judgment calls when adding or pruning tests:

- **Bug-first bar:** Keep only tests that go *red* on a specific, realistic bug not already caught by `tsc`, ESLint, `verify-gate.mjs`, or an existing test. If you cannot name the bug, omit or delete the test.

## High-Value Targets

- **Vitest (`src/**/__tests__/`):**
  - **Pure math & geometry:** OKLCH conversion and hue unwrapping (`auroraUtils`), anisotropic stretch, velocity ring buffer, momentum projection, boundary squish, and inverse-scale radius parsing (`LiquidGlass/internal`).
  - **State machines & routing:** hash/modal resolution, parent-section sync, scrollspy guards, StrictMode `destroy() -> activate()` recovery, and per-topic view-mode persistence (`useAppNavigation`, `useProcessStore`, `useAppStore`, `liquidGlassStore`).
  - **Browser seams & failure paths:** SSR missing globals, Safari/WebKit `SecurityError` (`history`, `localStorage`), listener deduplication and rAF-unsubscribe races (`useMediaQuery`, `useResizeObserver`, `idleCallback`, `domTranslatePatch`), and virtual-click classification (`virtualClick`).
  - **Content & binary pipelines:** MDX frontmatter/metadata compilation, legacy frontmatter parsers, and gzipped ASCII/tint payload dimensions (`articles`, `caseStudies`, `TulipAsciiPlayer`).
- **Playwright (`e2e/`):**
  - Real browser contracts unit tests cannot observe: WCAG 2.1 AA (`axe-core`) and ARIA IDREFs, keyboard flows (`Enter`/`Space`/`Escape`, `B-P-M-N` hotkey), Core Web Vitals and performance budgets (CLS `< 0.05`, LCP, INP, frame-1 render stability), responsive viewport overflow, nested or opaque-surface `backdrop-filter` blur, real mouse/CDP touchscreen drag physics and `touch-action`, drawer scrollability, and restricted-`localStorage` startup.

## Low-Value Tests to Omit or Delete

- **Smoke & presence checks:** Snapshots, "renders without crashing", and landmark DOM presence checks (`e2e/fixtures.ts` already runs `pageErrorGuard` on every E2E test, and `a11y.spec.ts` verifies visible landmarks).
- **Copy, classes & config constants:** Assertions on static copy (`cvData`), Tailwind class names, `boxShadow` strings, `SPRING` presets, or 1-line animation ternaries (`motionVariants`).
- **Mock mirrors & trivial code:** Pure "was it called" pass-through mocks, tests of 1-line helpers, and native JS/Zustand property checks. Keep helper functions unexported instead of exporting them solely for tests.
- **Duplicate paths:** Redundant `it.each` rows hitting the same branch, or unit/E2E cases already covered by a broader test in the suite.
