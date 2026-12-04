import fs from "node:fs";

const featureBoundaries = JSON.parse(
  fs.readFileSync(
    new URL("./feature-boundaries.json", import.meta.url),
    "utf8",
  ),
);

const featureBoundaryPatterns = Object.entries(featureBoundaries).map(
  ([featureDir, { publicEntries }]) => {
    const allowedModules = publicEntries.map((entry) =>
      entry.startsWith(`${featureDir}/`)
        ? entry.slice(featureDir.length + 1)
        : entry,
    );
    const allowedGroup =
      allowedModules.length === 1
        ? allowedModules[0]
        : `(?:${allowedModules.join("|")})`;

    return {
      regex: `(?:^|[./])${featureDir}/(?!${allowedGroup}(?:\\.tsx?)?$)`,
      message: `Deep Module Violation: Private child components of ${featureDir} cannot be imported from outside. Import only from ${publicEntries.join(", ")}. See eslint/feature-boundaries.json.`,
    };
  },
);

const generalRestrictedPatterns = [
  {
    regex: "^framer-motion$",
    message:
      "Build Invariant Violation: Import animations exclusively from 'motion/react' or 'motion'.",
  },
  {
    regex: "^@base-ui/react$",
    message:
      "Base UI Invariant Violation: Import primitives from direct subpaths (e.g. '@base-ui/react/dialog'), not the root barrel.",
  },
  {
    regex: "^(?:lucide-react|@heroicons/|react-icons|@tabler/icons-react)",
    message:
      "Icon Invariant Violation: Use bespoke Soft Glass Duotone icons from src/components/Icons.tsx instead of external icon packages.",
  },
];

export const boundaryConfigs = [
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [...featureBoundaryPatterns, ...generalRestrictedPatterns],
        },
      ],
    },
  },
  {
    files: ["src/utils/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...featureBoundaryPatterns,
            ...generalRestrictedPatterns,
            {
              regex: "(?:^|[./])(?:hooks|store|components)/",
              message:
                "Tier 2 (utils) cannot import from Tier 3 (store, hooks) or Tier 4/5 (components).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/store/**/*.{ts,tsx}", "src/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...featureBoundaryPatterns,
            ...generalRestrictedPatterns,
            {
              regex: "(?:^|[./])components/",
              message:
                "Tier 3 (store, hooks) cannot import from Tier 4/5 (components).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lazyComponents.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...featureBoundaryPatterns,
            ...generalRestrictedPatterns,
            {
              regex:
                "(?:^|[./])components/(?:ContactSection|Hero|Aurora)(?:\\.tsx?)?$",
              message:
                "Architecture Invariant Violation: ContactSection, Hero, and Aurora must remain static imports in App.tsx for Frame 1 skeleton stability. Do not lazy-load them. See .agents/rules/architecture.md.",
            },
          ],
        },
      ],
    },
  },
];
