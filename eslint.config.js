import { defineConfig } from "eslint/config";
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import eslintReact from "@eslint-react/eslint-plugin";
import reactYouMightNotNeedAnEffect from "eslint-plugin-react-you-might-not-need-an-effect";
import reactGoogleTranslate from "eslint-plugin-react-google-translate";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";
import sonarjs from "eslint-plugin-sonarjs";
import eslintPluginTailwindcss from "eslint-plugin-tailwindcss";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import jsxA11yX from "eslint-plugin-jsx-a11y-x";
import vitest from "@vitest/eslint-plugin";
import playwright from "eslint-plugin-playwright";

import { boundaryConfigs } from "./eslint/boundaries.js";

export default defineConfig(
  {
    ignores: [
      "dist",
      ".agents",
      "coverage",
      "playwright-report",
      "test-results",
    ],
  },
  {
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommendedTypeChecked,
      eslintReact.configs["strict-typescript"],
      reactYouMightNotNeedAnEffect.configs.recommended,
      sonarjs.configs.recommended,
      reactGoogleTranslate.configs.recommended,
      eslintPluginTailwindcss.configs["flat/recommended"] ||
        eslintPluginTailwindcss.configs.recommended,
      comments.recommended,
      jsxA11yX.configs.recommended,
    ],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
      parser: tseslint.parser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],

      // Custom React rule overrides
      "@eslint-react/no-missing-key": "error",
      "@eslint-react/no-array-index-key": "warn",

      // Unused vars: allow leading underscore and ignore rest siblings
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "sonarjs/no-unused-vars": "off",

      // Tailwind CSS rules (Prettier handles sorting via prettier-plugin-tailwindcss)
      "tailwindcss/classnames-order": "off",
      "tailwindcss/no-custom-classname": "off",
      "tailwindcss/no-unnecessary-arbitrary-value": "warn",
      "tailwindcss/no-arbitrary-value": "warn",

      // Require reasons on eslint-disable directives
      "@eslint-community/eslint-comments/require-description": "warn",
    },
    settings: {
      react: {
        version: "detect",
      },
      tailwindcss: {
        cssConfigPath: "./src/index.css",
      },
    },
  },
  ...boundaryConfigs,
  {
    extends: [js.configs.recommended],
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.node,
    },
  },
  {
    files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
    ignores: ["e2e/**"],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,
    },
  },
  {
    ...playwright.configs["flat/recommended"],
    files: ["e2e/**/*.ts", "playwright.config.ts"],
    languageOptions: {
      ecmaVersion: 2023,
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      ...playwright.configs["flat/recommended"].rules,
      "no-empty": ["error", { allowEmptyCatch: true }],
      "react-hooks/rules-of-hooks": "off",
      "react-refresh/only-export-components": "off",
      "tailwindcss/no-arbitrary-value": "off",
      "tailwindcss/no-unnecessary-arbitrary-value": "off",
    },
  },
  eslintConfigPrettier,
);
