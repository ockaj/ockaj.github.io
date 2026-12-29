# Portfolio — Ondrej Michal Očkaj

Single-page React portfolio showcasing business analysis and process optimization for Ondrej Michal Očkaj.

## Verification Pipeline

- **Cosmetic changes:** Finish without running commands (CSS, Tailwind classes, colors, spacing, copy, markdown).
- **Code/config changes:** Run `npm run verify` once when done; a zero exit code completes verification.
- **Browser & End-to-End:** When modifying flows covered by `e2e/*.spec.ts` (routing, drawers/modals, interactive UI, glass blur, a11y, or layout/CWV), run the matching `npx playwright test e2e/<spec>.spec.ts` (or `npm run test:a11y`). Run full `npm run test:e2e` on shared shell/layout changes or when requested.
- **Integrity:** Satisfy the existing suite by fixing application code. Treat tests, linters, and exit gates as immutable specifications.
- **Circuit breaker:** Halt after 3 failed verification attempts on the same issue. State the failing check, root cause hypothesis, and await direction.

## References

- [PRODUCT.md](./PRODUCT.md) — Career narrative, positioning, and verified facts for copywriting.
- [DESIGN.md](./DESIGN.md) — Read before styling, theming, or layout changes (tokens, visual hierarchy, aesthetic guardrails).
- [ICONS.md](./ICONS.md) — Read before adding or editing custom SVGs (Soft Glass Duotone specification).
