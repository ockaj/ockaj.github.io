# Portfolio — Ondrej Michal Očkaj

Single-page React portfolio showcasing business analysis and process optimization for Ondrej Michal Očkaj.

## Verification Pipeline

- **Cosmetic changes:** Finish immediately without running commands (CSS, Tailwind classes, colors, spacing, copy, markdown).
- **Inner loop (development):** Run `npm run check` (`gate` + `typecheck` in <2s) during logic, routing, or state edits. Once green, stop immediately.
- **Outer loop (task exit):** Run `npm run verify` once at task completion for logic, structural, or dependency edits. A zero exit code satisfies completion.
- **Browser & End-to-End:** Run `npm run test:e2e` or `npm run test:a11y` only when explicitly requested or verifying responsive layout morphs.
- **Integrity:** Satisfy the existing suite by fixing application code. Treat tests, linters, and exit gates as immutable specifications.
- **Circuit breaker:** Halt after 3 failed verification attempts on the same issue. State the failing check, root cause hypothesis, and await direction.

## References

- [PRODUCT.md](./PRODUCT.md) — Career narrative, positioning, and verified facts for copywriting.
- [DESIGN.md](./DESIGN.md) — Design tokens, visual hierarchy, and aesthetic guardrails.
- [ICONS.md](./ICONS.md) — Soft Glass Duotone icon specification.
- [eslint/feature-boundaries.json](./eslint/feature-boundaries.json) — Single source of truth for feature module public/private boundaries.
- [`.agents/rules/`](./.agents/rules/) — Non-enforced judgment calls (architecture, LiquidGlass, Base UI, motion, testing).
