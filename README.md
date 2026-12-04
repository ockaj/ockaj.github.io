# Ondrej Michal Očkaj — Business & Process Analyst Portfolio

Interactive single-page portfolio showcasing business analysis, BPMN 2.0 process modeling, and enterprise optimization work by Bc. Ondrej Michal Očkaj.

## Key Features

- **BPMN 2.0 Process Library & Interactive Blueprint**: Pan/zoom AS-IS and TO-BE SVG process diagrams (`react-zoom-pan-pinch`) plus a desktop SVG navigation blueprint (`#bpmn` / `b-p-m-n` hotkey).
- **LiquidGlass Surface System**: Tactile glass primitives with cursor-reactive specular bevels, magnetic pull, spring recoil, and reduced-motion/reduced-transparency fallbacks.
- **WebGL2 Aurora Background**: GPU shader background with hardware capability checks and vector SVG fallback.
- **Skeleton-First Loading**: Build-time `boneyard-js` skeletons across four responsive breakpoints for zero layout shift.
- **Dual-Mode CV & Technical Journal**: Interactive English/Slovak CV modal with PDF download, plus build-time compiled Markdown case studies and articles.

## Technology Stack

- **Core**: React 19, TypeScript 6, Vite 8 (Rolldown), Tailwind CSS v4 (LightningCSS)
- **UI & Motion**: Base UI (`@base-ui/react`), `motion/react` (v14+), `@number-flow/react`, Zustand 5
- **Content & Assets**: `@mdx-js/rollup` (`remark-frontmatter`, `remark-gfm`), `boneyard-js`, SVGO
- **Quality & Verification**: Custom exit gate (`scripts/verify-gate.mjs`), Vitest, Playwright + axe-core, ESLint 10 (React Compiler, SonarJS, Tailwind), React Doctor, Knip

## Getting Started

Requires **Node.js 24** and **npm**.

```bash
git clone https://github.com/ockaj/ockaj.github.io.git
cd ockaj.github.io
npm ci
npm run dev
```

Open `http://localhost:5173` in your browser. See `package.json` for all available scripts.

## Verification & Deployment

Run the full verification pipeline locally before cutting a release:

```bash
npm run verify
```

Pushes to `main`/`master` build and deploy static assets (`./dist`) to GitHub Pages via [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).
