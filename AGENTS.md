# Portfolio — Ondrej Michal Očkaj

Single-page React portfolio showcasing business analysis and process optimization.

## Verification Pipeline

- **Cosmetic changes:** Finish without running commands (copy, markdown, colors, minor Tailwind/CSS tweaks that cannot shift layout or blur surfaces).
- **Code/config changes:** Run `npm run verify` once when done; a zero exit code completes verification.
- **Browser & End-to-End:** When changing flows covered by `e2e/*.spec.ts` (including BPMN, session storage, routing, drawers, glass blur, a11y, or layout/CWV), run the matching `npx playwright test e2e/<spec>.spec.ts` (or `npm run test:a11y`). Run full `npm run test:e2e` on shared shell/layout changes.
- **Integrity:** Satisfy the existing suite by fixing application code. Treat tests, linters, and exit gates as immutable specifications.
- **Circuit breaker:** Halt after 3 failed verification attempts on the same issue. State the failing check, root cause hypothesis, and await direction.

## References

- [PRODUCT.md](./PRODUCT.md) — Read before copywriting (career narrative, positioning, verified facts).
- [DESIGN.md](./DESIGN.md) — Read before styling, theming, or layout changes (tokens, concentric radii, visual hierarchy, aesthetic guardrails).
- [ICONS.md](./ICONS.md) — Read before adding or editing custom SVGs (Soft Glass Duotone specification).
