import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const failures = [];

function fail(check, file, detail) {
  failures.push({ check, file, detail });
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function walkAllTsFiles(dirRel) {
  const sourceFiles = [];
  const testFiles = [];
  const absDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(absDir)) return { sourceFiles, testFiles };

  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.posix.join(dirRel, entry.name);
    if (entry.isDirectory()) {
      const sub = walkAllTsFiles(rel);
      sourceFiles.push(...sub.sourceFiles);
      testFiles.push(...sub.testFiles);
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      if (
        rel.includes("/__tests__/") ||
        entry.name.endsWith(".test.ts") ||
        entry.name.endsWith(".test.tsx") ||
        entry.name.endsWith(".spec.ts") ||
        entry.name.endsWith(".spec.tsx")
      ) {
        testFiles.push(rel);
      } else {
        sourceFiles.push(rel);
      }
    }
  }
  return { sourceFiles, testFiles };
}

const { sourceFiles, testFiles } = walkAllTsFiles("src");
const allSourceCorpus = new Map(
  sourceFiles.map((file) => [file, readText(file)]),
);

// 1. Load eslint/feature-boundaries.json (single source of truth for feature boundaries)
const featureBoundariesRaw = JSON.parse(
  readText("eslint/feature-boundaries.json"),
);
const featureRules = new Map(Object.entries(featureBoundariesRaw));

// Verify bidirectional parity between src/components/<Feature>/ and eslint/feature-boundaries.json
for (const [
  featureDir,
  { publicEntries, privateEntries },
] of featureRules.entries()) {
  const documentedNames = new Set();
  for (const ref of [...publicEntries, ...privateEntries]) {
    const modName = ref.startsWith(`${featureDir}/`)
      ? ref.slice(featureDir.length + 1)
      : ref;
    documentedNames.add(modName);
    const relBase = `src/components/${featureDir}/${modName}`;
    const exists =
      fs.existsSync(path.join(ROOT, `${relBase}.ts`)) ||
      fs.existsSync(path.join(ROOT, `${relBase}.tsx`));
    if (!exists) {
      fail(
        "Boundary Module Exists",
        "eslint/feature-boundaries.json",
        `Registered module "${relBase}" does not exist on disk.`,
      );
    }
  }

  function collectFeatureModules(absDir, relPrefix = "") {
    if (!fs.existsSync(absDir)) return;
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name === "__tests__") continue;
        const nextPrefix = relPrefix
          ? `${relPrefix}/${entry.name}`
          : entry.name;
        collectFeatureModules(path.join(absDir, entry.name), nextPrefix);
        continue;
      }
      if (!entry.name.endsWith(".ts") && !entry.name.endsWith(".tsx")) continue;
      const stem = entry.name.replace(/\.(?:ts|tsx)$/, "");
      const modRef = relPrefix ? `${relPrefix}/${stem}` : stem;
      if (!documentedNames.has(modRef)) {
        fail(
          "Unregistered Feature Module",
          `src/components/${featureDir}/${modRef}${path.extname(entry.name)}`,
          `Module "${modRef}" is missing from eslint/feature-boundaries.json.`,
        );
      }
    }
  }

  collectFeatureModules(path.join(ROOT, "src/components", featureDir));
}

// 2. Repo-Wide Source File Invariants (Seam Discipline, Error Handling, React 19, Anti-Bloat)
for (const [file, content] of allSourceCorpus.entries()) {
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const loc = `${file}:${lineNum}`;

    // Canonical Browser API Seams
    if (
      file !== "src/hooks/useAppNavigation.ts" &&
      /window\.history\.(?:replaceState|pushState)\b/.test(line)
    ) {
      fail(
        "History Seam",
        loc,
        "Use safeReplaceState or safePushState from src/hooks/useAppNavigation.ts.",
      );
    }

    if (
      file !== "src/hooks/useMediaQuery.ts" &&
      /window\.matchMedia\b/.test(line)
    ) {
      fail(
        "MediaQuery Seam",
        loc,
        "Use hooks or isReducedMotionPreferred from src/hooks/useMediaQuery.ts.",
      );
    }

    if (
      file !== "src/hooks/useResizeObserver.ts" &&
      /\bnew\s+ResizeObserver\b/.test(line)
    ) {
      fail(
        "ResizeObserver Seam",
        loc,
        "Use useResizeObserver from src/hooks/useResizeObserver.ts.",
      );
    }

    if (
      file !== "src/utils/idleCallback.ts" &&
      /window\.(?:requestIdleCallback|cancelIdleCallback)\b/.test(line)
    ) {
      fail(
        "IdleCallback Seam",
        loc,
        "Use requestIdle and cancelIdle from src/utils/idleCallback.ts.",
      );
    }

    if (
      file !== "src/components/Bpmn/bpmnStorage.ts" &&
      /window\.sessionStorage\b/.test(line)
    ) {
      fail(
        "SessionStorage Seam",
        loc,
        "Use getSessionStorageItem and setSessionStorageItem from src/components/Bpmn/bpmnStorage.ts.",
      );
    }

    if (
      file !== "src/utils/quicklink.ts" &&
      /from\s+["']quicklink["']/.test(line)
    ) {
      fail(
        "Quicklink Seam",
        loc,
        "Import prefetchAsset from src/utils/quicklink.ts instead of quicklink directly.",
      );
    }

    if (/from\s+["']framer-motion["']/.test(line)) {
      fail(
        "Motion Import Source",
        loc,
        'Import animations from "motion/react" instead of "framer-motion".',
      );
    }

    if (/\buseReducedMotion\b/.test(line)) {
      fail(
        "ReducedMotion Seam",
        loc,
        "Use usePrefersReducedMotion from src/hooks/useMediaQuery.ts instead of useReducedMotion from motion/react.",
      );
    }

    if (/\bdangerouslySetInnerHTML\b/.test(line)) {
      fail(
        "Zero innerHTML",
        loc,
        "dangerouslySetInnerHTML is prohibited by architecture security invariants.",
      );
    }

    // Anti-Suppression & Integrity Invariants (Zero Compiler/Linter Silencing in Source)
    if (/@(?:ts-ignore|ts-expect-error)\b/.test(line)) {
      fail(
        "No TypeScript Suppression",
        loc,
        "Do not silence TypeScript diagnostics with @ts-ignore or @ts-expect-error in application source code.",
      );
    }

    if (
      /\b(?:eslint-disable|eslint-disable-next-line|eslint-disable-line)\b/.test(
        line,
      )
    ) {
      fail(
        "No ESLint Suppression",
        loc,
        "Do not silence linter rules with eslint-disable comments in application source code.",
      );
    }

    // Type & Barrel Discipline
    if (/\bRecord\s*</.test(line)) {
      fail(
        "Forbid Record",
        loc,
        "Replace Record<K, V> with an explicit interface or index signature.",
      );
    }

    if (
      (file.startsWith("src/utils/") ||
        file.startsWith("src/hooks/") ||
        file.startsWith("src/store/") ||
        file.startsWith("src/data/") ||
        file.startsWith("src/components/")) &&
      /^\s*export\s+(?:\*|\{[^}]+\})\s+from\s+/.test(line)
    ) {
      fail(
        "No Re-Export Barrels",
        loc,
        "Export implementations directly from their owning module.",
      );
    }

    if (
      file.startsWith("src/components/") &&
      /\/(?:index|public)\.(?:ts|tsx)$/.test(file)
    ) {
      fail(
        "No Runtime Barrel File",
        file,
        "Do not create index.ts/public.ts barrel files under src/components/.",
      );
    }

    // Typography, CSS Layout, Motion, and Base UI Invariants
    if (
      file !== "src/easterEgg/TulipAsciiPlayer.tsx" &&
      /\bfont-mono\b/.test(line)
    ) {
      fail(
        "Font Mono Seam",
        loc,
        "Reserve font-mono exclusively for TulipAsciiPlayer.tsx.",
      );
    }

    if (/\bcontent-visibility\s*:\s*auto\b/.test(line)) {
      fail(
        "No Content-Visibility Auto",
        loc,
        "Do not use content-visibility: auto; it breaks scrollIntoView and ScrollSpy coordinates.",
      );
    }

    if (
      file !== "src/utils/springConfig.ts" &&
      !file.startsWith("src/components/LiquidGlass/internal/") &&
      /\b(?:stiffness|damping|mass)\s*:/.test(line)
    ) {
      fail(
        "Spring Preset Discipline",
        loc,
        "Reuse SPRING presets from src/utils/springConfig.ts instead of inline stiffness/damping/mass.",
      );
    }

    // React 19 & Data Immutability
    if (/\b(?:forwardRef|useContext)\s*\(/.test(line)) {
      fail(
        "React 19 Primitives",
        loc,
        "Use ref props instead of forwardRef and use(Context) instead of useContext.",
      );
    }

    if (file.startsWith("src/data/") && /\.sort\s*\(/.test(line)) {
      fail(
        "Immutable Sort",
        loc,
        "Use .toSorted() instead of mutating .sort() in data modules.",
      );
    }

    // Layer Inversion & Feature Encapsulation
    const importMatch = line.match(/from\s+["']([^"']+)["']/);
    if (importMatch) {
      const spec = importMatch[1];
      if (
        file.startsWith("src/utils/") &&
        /(?:^|[./])(?:hooks|store|components)\//.test(spec)
      ) {
        fail(
          "Layer Inversion",
          loc,
          `Tier 2 (utils) cannot import "${spec}" from higher tiers.`,
        );
      }
      if (
        (file.startsWith("src/store/") || file.startsWith("src/hooks/")) &&
        /(?:^|[./])components\//.test(spec)
      ) {
        fail(
          "Layer Inversion",
          loc,
          `Tier 3 (store/hooks) cannot import "${spec}" from Tier 4/5 components.`,
        );
      }

      for (const [featureDir, { publicEntries }] of featureRules.entries()) {
        const featureMatch = spec.match(
          new RegExp(`(?:^|[./])${featureDir}/([^"'.]+)`),
        );
        if (featureMatch && !file.startsWith(`src/components/${featureDir}/`)) {
          const importedSub = `${featureDir}/${featureMatch[1]}`;
          if (!publicEntries.includes(importedSub)) {
            fail(
              "Feature Boundary Leak",
              loc,
              `External import "${spec}" bypasses ${featureDir} public entry points (${publicEntries.join(", ")}).`,
            );
          }
        }
      }
    }
  });

  // Silent Error Swallowing
  if (/catch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(content)) {
    fail(
      "No Empty Catch",
      file,
      "Empty catch block without fallback return, recovery state, or rationale.",
    );
  }
  if (
    /\.catch\(\s*\([^)]*\)\s*=>\s*\{\s*(?:\/\/[^\n]*\s*)*\}\s*\)/.test(content)
  ) {
    fail(
      "No Silent Promise Catch",
      file,
      "Promise .catch() swallows errors without state rollback or fallback handling.",
    );
  }

  // React 19 useEffectEvent & Anti-Bloat Patterns
  if (
    /use(?:Layout)?Effect\(\(\)\s*=>\s*\{\s*(?:on[A-Z]\w*|[a-zA-Z]*[Cc]allback\w*|[a-zA-Z]*[Hh]andler\w*)Ref\.current\s*=/.test(
      content,
    )
  ) {
    fail(
      "React 19 useEffectEvent",
      file,
      "Use React 19 useEffectEvent instead of syncing callbacks into a ref inside an effect.",
    );
  }

  if (/useEffect\(\(\)\s*=>\s*\{\s*set[A-Z]\w*\(/.test(content)) {
    fail(
      "No Sync setState in useEffect",
      file,
      "Derive state during render instead of calling setState synchronously at the top of useEffect.",
    );
  }

  if (
    /useMemo\(\(\)\s*=>\s*(?:normalize\w+|\w+\.findIndex|Boolean|String|Number)\(/.test(
      content,
    )
  ) {
    fail(
      "No Primitive useMemo",
      file,
      "Compute simple primitive expressions directly during render without useMemo.",
    );
  }

  if (
    /useCallback\(\s*\((\w+)(?::[^)]+)?\)\s*=>\s*\{\s*\w+\(\1\);\s*\}/.test(
      content,
    )
  ) {
    fail(
      "No Pass-Through useCallback",
      file,
      "Pass the underlying handler directly instead of wrapping it in a pass-through useCallback.",
    );
  }

  // Nested Interactive HTML & Base UI KeepMounted in TSX (multi-line safe)
  if (file.endsWith(".tsx")) {
    const hasAnimatePresence = /<AnimatePresence\b/.test(content);
    const keepMountedRegex = hasAnimatePresence
      ? /<([A-Z]\w*\.(?:Portal|Panel))\b([^>]*)>/g
      : /<((?:Alert)?Dialog\.Portal)\b([^>]*)>/g;

    for (const match of content.matchAll(keepMountedRegex)) {
      const [, tagName, attrs] = match;
      const hasKeepMounted =
        /\bkeepMounted\b/.test(attrs) &&
        !/\bkeepMounted\s*=\s*\{\s*false\s*\}/.test(attrs);
      if (!hasKeepMounted) {
        const lineNum = content.slice(0, match.index).split(/\r?\n/).length;
        fail(
          "Base UI KeepMounted",
          `${file}:${lineNum}`,
          `Add keepMounted to <${tagName} keepMounted> to preserve exit transitions.`,
        );
      }
    }

    if (
      /<(?:Tab|DraggableTab)\b[\s\S]*?<button\b[\s\S]*?<\/(?:Tab|DraggableTab)>/.test(
        content,
      )
    ) {
      fail(
        "Valid HTML Nesting",
        file,
        "Do not nest a <button> element inside a <Tab> or <DraggableTab> button.",
      );
    }
    if (/<button\b[^>]*>[\s\S]*?<button\b[\s\S]*?<\/button>/.test(content)) {
      fail(
        "Valid HTML Nesting",
        file,
        "Do not nest a <button> element inside another <button>.",
      );
    }

    // Liquid Glass Blur Stacking & Opaque Overlay Guard (brace- and comment-aware JSX scan)
    if (!file.startsWith("src/components/LiquidGlass/")) {
      const OPAQUE_GLASS_HOST_FILES = new Set([
        "src/components/BaseDrawer.tsx",
        "src/components/Bpmn/BpmnOverlay.tsx",
        "src/components/CaseStudies/CaseStudyDrawer.tsx",
        "src/components/Journal/JournalDrawer.tsx",
        "src/components/LoadingScreen/LoadingScreen.tsx",
        "src/components/PdfViewerModal/InteractiveCvView.tsx",
        "src/components/PdfViewerModal/PdfViewerModal.tsx",
        "src/easterEgg/TulipsOverlay.tsx",
      ]);
      const GLASS_COMPONENTS = new Set([
        "StaticGlass",
        "InteractiveGlass",
        "LiquidGlassButton",
      ]);
      const isOpaqueHost = OPAQUE_GLASS_HOST_FILES.has(file);

      // Strip // and /* */ comments outside string literals while preserving newlines for exact line numbers
      const stripped = content.replace(
        /"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,
        (token) =>
          token.startsWith("//") || token.startsWith("/*")
            ? token.replace(/[^\r\n]/g, " ")
            : token,
      );

      const glassStack = [];
      let idx = 0;
      const len = stripped.length;

      while (idx < len) {
        const lt = stripped.indexOf("<", idx);
        if (lt === -1) break;

        const nextChar = stripped[lt + 1];
        if (!nextChar || !/[A-Za-z/]/.test(nextChar)) {
          idx = lt + 1;
          continue;
        }

        const isClosing = nextChar === "/";
        const nameStart = isClosing ? lt + 2 : lt + 1;
        let nameEnd = nameStart;
        while (nameEnd < len && /[A-Za-z0-9_.]/.test(stripped[nameEnd])) {
          nameEnd++;
        }
        const tagName = stripped.slice(nameStart, nameEnd);
        if (!tagName) {
          idx = lt + 1;
          continue;
        }

        // Advance to matching `>` while respecting quotes and `{ ... }` JSX expressions (e.g. `() =>`, `a > b`)
        let pos = nameEnd;
        let braceDepth = 0;
        let quote = null;
        while (pos < len) {
          const ch = stripped[pos];
          if (quote) {
            if (ch === "\\") {
              pos += 2;
              continue;
            }
            if (ch === quote) quote = null;
          } else if (ch === '"' || ch === "'" || ch === "`") {
            quote = ch;
          } else if (ch === "{") {
            braceDepth++;
          } else if (ch === "}") {
            if (braceDepth > 0) braceDepth--;
          } else if (ch === ">" && braceDepth === 0) {
            break;
          }
          pos++;
        }

        if (pos >= len) break;

        if (isClosing) {
          for (let i = glassStack.length - 1; i >= 0; i--) {
            if (glassStack[i].tagName === tagName) {
              glassStack.splice(i, 1);
              break;
            }
          }
          idx = pos + 1;
          continue;
        }

        const rawAttrs = stripped.slice(nameEnd, pos);
        const isSelfClosing = rawAttrs.trimEnd().endsWith("/");
        const isGlassComponent = GLASS_COMPONENTS.has(tagName);
        const isCssBlurredContainer =
          !isGlassComponent &&
          /\bbackdrop-blur-(?!none\b)[a-z0-9[\]-]+/.test(rawAttrs);

        if (isGlassComponent) {
          const blurDisabled =
            /\bblur\s*=\s*\{\s*false\s*\}/.test(rawAttrs) ||
            /\bvariant\s*=\s*["'](?:filled|toolbar)["']/.test(rawAttrs);
          const lineNum = stripped.slice(0, lt).split(/\r?\n/).length;

          if (!blurDisabled) {
            const hasBlurredParent = glassStack.some((entry) => entry.blurs);
            if (hasBlurredParent) {
              fail(
                "No Nested Glass Blur",
                `${file}:${lineNum}`,
                `Pass blur={false} or variant="toolbar" on <${tagName}> nested inside a blurred glass container.`,
              );
            } else if (isOpaqueHost) {
              fail(
                "No Opaque Overlay Glass Blur",
                `${file}:${lineNum}`,
                `Pass blur={false} (or variant="filled"/"toolbar") on <${tagName}> inside opaque overlay/modal surfaces.`,
              );
            }
          }

          if (!isSelfClosing) {
            glassStack.push({ tagName, blurs: !blurDisabled });
          }
        } else if (!isSelfClosing) {
          glassStack.push({ tagName, blurs: isCssBlurredContainer });
        }

        // Step inside `render={<LiquidGlassButton ... />}` by advancing past the tag name when attributes contain nested JSX
        idx =
          !isGlassComponent &&
          /<(?:StaticGlass|InteractiveGlass|LiquidGlassButton)\b/.test(rawAttrs)
            ? nameEnd
            : pos + 1;
      }
    }
  }

  // Dead useSpring allocations per file
  for (const m of content.matchAll(/const\s+(\w+)\s*=\s*useSpring\(/g)) {
    const springVar = m[1];
    const occurrences = content.match(new RegExp(`\\b${springVar}\\b`, "g"));
    if (!occurrences || occurrences.length < 2) {
      fail(
        "No Dead useSpring",
        file,
        `useSpring variable "${springVar}" is allocated but never consumed.`,
      );
    }
  }
}

// 3. Dead SPRING Preset Check across src/utils/springConfig.ts
const springConfigContent = readText("src/utils/springConfig.ts");
const springBlockMatch = springConfigContent.match(
  /export const SPRING = \{([\s\S]*?)\} as const;/,
);
if (springBlockMatch) {
  const springKeys = [
    ...springBlockMatch[1].matchAll(/^\s{2}([a-zA-Z0-9_]+):\s*\{/gm),
  ].map((m) => m[1]);
  const combinedCorpus = [...allSourceCorpus.values()].join("\n");
  for (const key of springKeys) {
    if (!new RegExp(`\\bSPRING\\.${key}\\b`).test(combinedCorpus)) {
      fail(
        "Unused SPRING Preset",
        "src/utils/springConfig.ts",
        `SPRING.${key} is defined in springConfig.ts but never referenced in src/.`,
      );
    }
  }
}

// 4. Key Architectural Seam Invariants
const navContent = readText("src/hooks/useAppNavigation.ts");
if (!navContent.includes("isValidModalHash(currentHash)")) {
  fail(
    "ScrollSpy Modal Guard",
    "src/hooks/useAppNavigation.ts",
    "commitScrollSpyHash must guard modal hashes via isValidModalHash(currentHash).",
  );
}
if (
  !/function alignParentSection[\s\S]*?setActiveSection\(parentSection\)/.test(
    navContent,
  )
) {
  fail(
    "Modal Parent Section Sync",
    "src/hooks/useAppNavigation.ts",
    "alignParentSection must synchronize activeSection to parentSection.",
  );
}

const processLibContent = readText(
  "src/components/ProcessLibrary/ProcessLibrary.tsx",
);
if (
  !processLibContent.includes('useEntityModal("lightbox", PROCESS_ITEMS_BY_ID)')
) {
  fail(
    "Lightbox Seam",
    "src/components/ProcessLibrary/ProcessLibrary.tsx",
    'ProcessLibrary must manage lightbox state via useEntityModal("lightbox", PROCESS_ITEMS_BY_ID).',
  );
}

const navbarContent = readText("src/components/Navigation/Navbar.tsx");
if (!navbarContent.includes('useModal("nav")')) {
  fail(
    "Navbar Modal Seam",
    "src/components/Navigation/Navbar.tsx",
    'Navbar must manage mobile menu modal state via useModal("nav").',
  );
}

const pdfModalContent = readText(
  "src/components/PdfViewerModal/PdfViewerModal.tsx",
);
if (/\bsm:(?:hidden|flex)\b/.test(pdfModalContent)) {
  fail(
    "Breakpoint Alignment",
    "src/components/PdfViewerModal/PdfViewerModal.tsx",
    "Align responsive header actions and tabs on md: (768px) to match useIsMobile().",
  );
}

const articlesContent = readText("src/data/articles.ts");
if (
  !articlesContent.includes("fm.readTime || mod.readTime") ||
  !articlesContent.includes("fm.excerpt || mod.excerpt")
) {
  fail(
    "Frontmatter Precedence",
    "src/data/articles.ts",
    "Frontmatter fm.readTime and fm.excerpt must take precedence over generated mod defaults.",
  );
}

// 5. Test Suite Quality & Boundary Coverage across __tests__
for (const testFile of testFiles) {
  const content = readText(testFile);

  if (!/\bdescribe\s*\(/.test(content) || !/\b(?:it|test)\s*\(/.test(content)) {
    fail(
      "Test Structure",
      testFile,
      "Test file must contain describe() and it()/test() blocks.",
    );
  }

  if (/\b(?:describe|it|test)\.(?:only|skip)\b/.test(content)) {
    fail(
      "No Focused or Skipped Tests",
      testFile,
      "Remove .only or .skip modifiers from test definitions.",
    );
  }

  if (
    /expect\(\s*(?:true|false|1|0)\s*\)\.toBe\(\s*(?:true|false|1|0)\s*\)/.test(
      content,
    )
  ) {
    fail(
      "No Tautological Assertions",
      testFile,
      "Replace tautological expect(literal).toBe(literal) with real behavioral assertions.",
    );
  }

  const itBlocks = content.split(/\b(?:it|test)\s*\(/).slice(1);
  for (const block of itBlocks) {
    if (!/\bexpect\s*\(/.test(block)) {
      fail(
        "Assertion Required",
        testFile,
        "Every it()/test() block must contain at least one expect() assertion.",
      );
    }
  }

  if (
    !/\b(?:null|undefined|false|NaN|throw|Error|invalid|empty|missing|reduced|fallback|unknown)\b/i.test(
      content,
    )
  ) {
    fail(
      "Boundary Test Coverage",
      testFile,
      "Test file must include boundary, invalid-input, or failure-path test cases.",
    );
  }
}

// 6. Config & Metadata Parity
const doctorConfig = readText("doctor.config.ts");
for (const match of doctorConfig.matchAll(/"(src\/[^"]+)"/g)) {
  const targetFile = match[1];
  if (!fs.existsSync(path.join(ROOT, targetFile))) {
    fail(
      "Doctor Config Target Exists",
      "doctor.config.ts",
      `Referenced file "${targetFile}" does not exist.`,
    );
  }
}

const faqDataContent = readText("src/data/faqData.ts");
const indexHtmlContent = readText("index.html");
for (const m of faqDataContent.matchAll(/question:\s*"([^"]+)"/g)) {
  const question = m[1];
  if (!indexHtmlContent.includes(question)) {
    fail(
      "FAQ JSON-LD Parity",
      "index.html",
      `Missing FAQ question in JSON-LD: "${question}"`,
    );
  }
}

// 7. CSS, Icon SVG, and Static Asset Security Invariants
const indexCssContent = readText("src/index.css");
if (/\bcontent-visibility\s*:\s*auto\b/.test(indexCssContent)) {
  fail(
    "No Content-Visibility Auto",
    "src/index.css",
    "Do not use content-visibility: auto in src/index.css.",
  );
}

const NON_OKLCH_COLOR_MIX_REGEX = /color-mix\(\s*in\s+(?!oklch\b)[a-z-]+/i;
if (NON_OKLCH_COLOR_MIX_REGEX.test(indexCssContent)) {
  fail(
    "OKLCH Color-Mix Preference",
    "src/index.css",
    "Use color-mix(in oklch, ...) instead of non-OKLCH color spaces (e.g. srgb, hsl).",
  );
}
for (const [file, content] of allSourceCorpus.entries()) {
  if (NON_OKLCH_COLOR_MIX_REGEX.test(content)) {
    fail(
      "OKLCH Color-Mix Preference",
      file,
      "Use color-mix(in oklch, ...) instead of non-OKLCH color spaces (e.g. srgb, hsl).",
    );
  }
}

const iconsTsxContent = readText("src/components/Icons.tsx");
if (
  !/interface\s+IconProps\s+extends\s+Omit<[\s\S]*?"strokeWidth"/.test(
    iconsTsxContent,
  )
) {
  fail(
    "Icon StrokeWidth Lock",
    "src/components/Icons.tsx",
    'IconProps must omit "strokeWidth" so icon stroke weights remain calibrated to the 20x20 grid.',
  );
}

const iconsDir = path.join(ROOT, "src/icons");
if (fs.existsSync(iconsDir)) {
  for (const entry of fs.readdirSync(iconsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".svg")) continue;
    const rel = `src/icons/${entry.name}`;
    const svg = readText(rel);
    if (!svg.includes('viewBox="0 0 20 20"')) {
      fail(
        "Icon SVG ViewBox",
        rel,
        'Source UI icons must use viewBox="0 0 20 20".',
      );
    }
  }
}

function walkFilesByExt(dirRel, ext) {
  const results = [];
  const absDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(absDir)) return results;
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.posix.join(dirRel, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFilesByExt(rel, ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(rel);
    }
  }
  return results;
}

for (const svgFile of walkFilesByExt("public/BPMN_models", ".svg")) {
  const svg = readText(svgFile);
  if (/<script\b|\bon[a-z]+\s*=/i.test(svg)) {
    fail(
      "BPMN SVG Security",
      svgFile,
      "BPMN SVGs must not contain <script> tags or inline event handlers.",
    );
  }
}

for (const mdFile of walkFilesByExt("src/data", ".md")) {
  const md = readText(mdFile);
  if (/<(?:script|iframe)\b/i.test(md)) {
    fail(
      "Markdown Security",
      mdFile,
      "Markdown content must not contain raw <script> or <iframe> elements.",
    );
  }
}

if (failures.length > 0) {
  console.error(`\n✗ Exit Gate Failed (${failures.length} issue(s)):`);
  for (const f of failures) {
    console.error(`  [${f.check}] ${f.file} -> ${f.detail}`);
  }
  process.exit(1);
}

console.log(
  `✓ Exit Gate Passed (${sourceFiles.length} source files, ${testFiles.length} test suites, feature boundaries, and asset invariants verified).`,
);
