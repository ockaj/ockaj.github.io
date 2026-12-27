import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import checker from "vite-plugin-checker";
import { visualizer } from "rollup-plugin-visualizer";
import { boneyardPlugin } from "boneyard-js/vite";
import { createMdxPlugin } from "./vite/mdxPlugin.ts";
import { createRawOverflowCssPlugin } from "./vite/rawOverflowCssPlugin.ts";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    createMdxPlugin(),
    react(),
    boneyardPlugin(),

    babel({
      presets: [reactCompilerPreset()],
    }),
    tailwindcss(),
    createRawOverflowCssPlugin(),
    checker({
      typescript: {
        tsconfigPath: "./tsconfig.app.json",
      },
      overlay: {
        initialIsOpen: false,
        position: "br",
      },
      terminal: true,
      enableBuild: false,
    }),
    mode === "analyze" &&
      visualizer({
        open: true,
        gzipSize: true,
        brotliSize: true,
      }),
  ].filter(Boolean),

  build: {
    minify: true,
    target: "es2023",
    sourcemap: false,
    cssCodeSplit: true,
    cssMinify: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-motion",
              test: /node_modules[\\/](motion|framer-motion)/,
            },
            {
              name: "vendor-base-ui",
              test: /node_modules[\\/]@base-ui/,
            },
            {
              name: "vendor-react",
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  css: {
    transformer: "lightningcss",
  },
  tsconfig: "./tsconfig.app.json",
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    fs: {
      strict: "extended",
    },
    warmup: {
      clientFiles: ["./src/main.tsx", "./src/App.tsx", "./src/index.css"],
    },
  },
}));
