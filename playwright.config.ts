import { defineConfig, devices } from "@playwright/test";

const VITALS_SPECS = [/cwv\.spec\.ts$/, /cls\.spec\.ts$/];

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:4173",
    viewport: { width: 1440, height: 900 },
    trace: "on-first-retry",
  },
  projects: [
    {
      // Functional specs run in parallel across all workers.
      name: "chromium",
      testIgnore: VITALS_SPECS,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // LCP/INP are timing-sensitive: run only after the parallel suite finishes, one spec at a time.
      name: "vitals-lcp-inp",
      testMatch: /cwv\.spec\.ts$/,
      dependencies: ["chromium"],
      fullyParallel: false,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // CLS is also load-sensitive: run last, after LCP/INP.
      name: "vitals-cls",
      testMatch: /cls\.spec\.ts$/,
      dependencies: ["vitals-lcp-inp"],
      fullyParallel: false,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npx vite preview --port 4173 --strictPort --host localhost",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
