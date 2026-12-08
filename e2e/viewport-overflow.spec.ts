import { expect, seedLoadedSession, test } from "./fixtures";

const VIEWPORTS = [
  { label: "320x844", width: 320, height: 844 },
  { label: "768x1024", width: 768, height: 1024 },
  { label: "1023x1024", width: 1023, height: 1024 },
  { label: "1024x800", width: 1024, height: 800 },
  { label: "844x390", width: 844, height: 390 },
] as const;

const GUARDED_SELECTORS = [
  "#home h1",
  "#contact a[href^='mailto:']",
  "#journal article",
  "#skills",
];

test.describe("Viewport overflow and layout regressions", () => {
  for (const { label, width, height } of VIEWPORTS) {
    test(`/ fits without horizontal overflow at ${label}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seedLoadedSession(page);
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      const { sideways, outside } = await page.evaluate((list) => {
        const edge = document.documentElement.clientWidth;
        const past = (el: Element) => {
          const r = el.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            (r.left < -0.5 || r.right > edge + 0.5)
          );
        };
        return {
          sideways: Math.max(0, document.documentElement.scrollWidth - edge),
          outside: list.filter((s) =>
            [...document.querySelectorAll(s)].some(past),
          ),
        };
      }, GUARDED_SELECTORS);

      expect(sideways).toBe(0);
      expect(outside).toEqual([]);
    });
  }

  test("Hero clears fixed navbar and avoids scroll indicator overlap at 844x390", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedLoadedSession(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const { navBottom, heroHeadingTop, ctaBottom, flowTop } =
      await page.evaluate(() => {
        const nav = document.querySelector("nav");
        const h1 = document.querySelector("#home h1");
        const cta = document.querySelector(
          '#home a[aria-label="View Case Studies"]',
        );
        const flow = document.querySelector(
          '#home a[aria-label="Scroll process flow"]',
        );
        return {
          navBottom: nav ? nav.getBoundingClientRect().bottom : 0,
          heroHeadingTop: h1 ? h1.getBoundingClientRect().top : 0,
          ctaBottom: cta ? cta.getBoundingClientRect().bottom : 0,
          flowTop: flow ? flow.getBoundingClientRect().top : 0,
        };
      });

    expect(heroHeadingTop).toBeGreaterThanOrEqual(navBottom);
    expect(flowTop).toBeGreaterThanOrEqual(ctaBottom);
  });

  test("Rotated touch phone hides Flow indicator and clears fixed navbar at 844x390", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await seedLoadedSession(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const { navBottom, heroHeadingTop, flowCount } = await page.evaluate(() => {
      const nav = document.querySelector("nav");
      const h1 = document.querySelector("#home h1");
      const flow = document.querySelectorAll(
        '#home a[aria-label="Scroll process flow"]',
      );
      return {
        navBottom: nav ? nav.getBoundingClientRect().bottom : 0,
        heroHeadingTop: h1 ? h1.getBoundingClientRect().top : 0,
        flowCount: flow.length,
      };
    });

    await context.close();

    expect(flowCount).toBe(0);
    expect(heroHeadingTop).toBeGreaterThanOrEqual(navBottom);
  });

  test("CV modal fits without horizontal overflow at 320px", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedLoadedSession(page);
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/#cv", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const modalTitle = page.locator("#modal-title");
    await expect(modalTitle).toBeVisible();

    const { sideways, titleHeight } = await page.evaluate(() => {
      const edge = document.documentElement.clientWidth;
      const title = document.querySelector("#modal-title");
      return {
        sideways: Math.max(0, document.documentElement.scrollWidth - edge),
        titleHeight: title ? title.getBoundingClientRect().height : 0,
      };
    });

    expect(sideways).toBe(0);
    expect(titleHeight).toBeLessThanOrEqual(24);
  });
});
