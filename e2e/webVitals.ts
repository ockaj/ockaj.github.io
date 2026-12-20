import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import type {
  CLSMetricWithAttribution,
  INPMetricWithAttribution,
  LCPMetricWithAttribution,
} from "web-vitals/attribution";

const WEB_VITALS_IIFE_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../node_modules/web-vitals/dist/web-vitals.attribution.iife.js",
);
// Playwright wraps `addInitScript` in a function scope, so expose the `var webVitals` binding explicitly.
const WEB_VITALS_IIFE_SOURCE = `${readFileSync(WEB_VITALS_IIFE_PATH, "utf8")}\nwindow.webVitals = webVitals;`;

interface ClsSnapshot {
  value: number;
  rating: CLSMetricWithAttribution["rating"];
  largestShiftTarget?: string;
  largestShiftValue?: number;
  loadState?: string;
}

interface InpSnapshot {
  value: number;
  rating: INPMetricWithAttribution["rating"];
  interactionTarget?: string;
  interactionType?: string;
}

interface LcpSnapshot {
  value: number;
  rating: LCPMetricWithAttribution["rating"];
  target?: string;
  tagName: string;
  inHome: boolean;
}

export interface WebVitalsSnapshot {
  cls: ClsSnapshot;
  inp: InpSnapshot;
  lcp: LcpSnapshot | null;
}

interface WebVitalsGlobal {
  onCLS: (
    onReport: (metric: CLSMetricWithAttribution) => void,
    opts?: { reportAllChanges?: boolean },
  ) => void;
  onINP: (
    onReport: (metric: INPMetricWithAttribution) => void,
    opts?: { reportAllChanges?: boolean; durationThreshold?: number },
  ) => void;
  onLCP: (
    onReport: (metric: LCPMetricWithAttribution) => void,
    opts?: { reportAllChanges?: boolean },
  ) => void;
}

interface WebVitalsWindow extends Window {
  webVitals?: WebVitalsGlobal;
  __cwv?: WebVitalsSnapshot;
}

/**
 * Injects Google's `web-vitals` attribution IIFE bundle before navigation and
 * streams CLS, LCP, and INP updates into `window.__cwv` using `reportAllChanges: true`.
 */
export async function installWebVitals(page: Page): Promise<void> {
  await page.addInitScript({ content: WEB_VITALS_IIFE_SOURCE });
  await page.addInitScript(() => {
    const win = window as WebVitalsWindow;
    const state: WebVitalsSnapshot = {
      cls: { value: 0, rating: "good" },
      inp: { value: 0, rating: "good" },
      lcp: null,
    };
    win.__cwv = state;

    const wv = win.webVitals;
    if (!wv) {
      throw new Error("web-vitals attribution IIFE failed to initialize");
    }

    wv.onCLS(
      (metric) => {
        state.cls = {
          value: metric.value,
          rating: metric.rating,
          largestShiftTarget: metric.attribution?.largestShiftTarget,
          largestShiftValue: metric.attribution?.largestShiftValue,
          loadState: metric.attribution?.loadState,
        };
      },
      { reportAllChanges: true },
    );

    wv.onINP(
      (metric) => {
        state.inp = {
          value: metric.value,
          rating: metric.rating,
          interactionTarget: metric.attribution?.interactionTarget,
          interactionType: metric.attribution?.interactionType,
        };
      },
      { reportAllChanges: true, durationThreshold: 16 },
    );

    wv.onLCP(
      (metric) => {
        const entry =
          metric.attribution?.lcpEntry ??
          metric.entries[metric.entries.length - 1];
        const el = entry?.element ?? null;
        state.lcp = {
          value: metric.value,
          rating: metric.rating,
          target: metric.attribution?.target,
          tagName: el?.tagName ?? "",
          inHome: Boolean(el?.closest("#home")),
        };
      },
      { reportAllChanges: true },
    );
  });
}

/**
 * Waits two animation frames so buffered performance entries flush before reading.
 * Pass `{ finalize: true }` at the end of a test to emit a synthetic `visibilitychange`
 * (`hidden`) event so lifecycle-gated metrics report their final values.
 */
export async function readWebVitals(
  page: Page,
  options: { finalize?: boolean } = {},
): Promise<WebVitalsSnapshot> {
  await page.evaluate(
    async ({ finalize }) => {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      if (finalize) {
        Object.defineProperty(document, "visibilityState", {
          value: "hidden",
          configurable: true,
        });
        Object.defineProperty(document, "hidden", {
          value: true,
          configurable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
      }
    },
    { finalize: options.finalize ?? false },
  );

  return page.evaluate(
    () =>
      (window as WebVitalsWindow).__cwv ?? {
        cls: { value: 0, rating: "good" },
        inp: { value: 0, rating: "good" },
        lcp: null,
      },
  );
}
