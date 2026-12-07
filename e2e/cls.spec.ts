import { test, expect, skipLoadingScreen } from "./fixtures";

interface ClsWindow extends Window {
  __clsScore?: number;
}

async function installClsObserver(
  page: import("@playwright/test").Page,
): Promise<void> {
  await page.addInitScript(() => {
    const win = window as ClsWindow;
    win.__clsScore = 0;
    const observer = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries()) {
        const shift = entry as PerformanceEntry & {
          hadRecentInput?: boolean;
          value?: number;
        };
        if (!shift.hadRecentInput && typeof shift.value === "number") {
          win.__clsScore = (win.__clsScore ?? 0) + shift.value;
        }
      }
    });
    observer.observe({ type: "layout-shift", buffered: true });
  });
}

async function readClsScore(
  page: import("@playwright/test").Page,
): Promise<number> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
  return page.evaluate(() => (window as ClsWindow).__clsScore ?? 0);
}

async function assertFullFlowCls(
  page: import("@playwright/test").Page,
): Promise<void> {
  await installClsObserver(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await skipLoadingScreen(page);

  expect(await readClsScore(page)).toBeLessThan(0.05);

  const sections = [
    "#home",
    "#work",
    "#skills",
    "#processes",
    "#journal",
    "#faq",
    "#contact",
  ];
  for (const sectionId of sections) {
    const section = page.locator(sectionId);
    if (await section.isVisible().catch(() => false)) {
      await section.scrollIntoViewIfNeeded();
      await expect(section).toBeInViewport({ timeout: 2000 }).catch(() => {});
    }
  }

  expect(await readClsScore(page)).toBeLessThan(0.05);

  await page.goto("/#contact", { waitUntil: "load" });
  await expect(page.locator("#contact")).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  expect(await readClsScore(page)).toBeLessThan(0.05);
}

test.describe("Cumulative Layout Shift (CLS)", () => {
  test("stays below 0.05 across initial load, full scroll, and anchor jump on desktop", async ({
    page,
  }) => {
    await assertFullFlowCls(page);
  });

  test.describe("Mobile (375×812, 4x CPU slowdown)", () => {
    test.use({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      isMobile: true,
    });

    test.beforeEach(async ({ page, context }) => {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    });

    test("stays below 0.05 across initial load, full scroll, and anchor jump on mobile", async ({
      page,
    }) => {
      await assertFullFlowCls(page);
    });
  });
});
