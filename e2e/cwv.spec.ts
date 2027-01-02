import { test, expect, seedLoadedSession } from "./fixtures";
import { installWebVitals, readWebVitals } from "./webVitals";

const LCP_BUDGET_MS = 2500;
const INP_BUDGET_MS = 200;

function formatLcpFailure(
  label: string,
  lcp: Awaited<ReturnType<typeof readWebVitals>>["lcp"],
): string {
  const target = lcp?.target ? ` (target=${lcp.target})` : "";
  return `${label} LCP ${Math.round(lcp?.value ?? 0)}ms >= ${LCP_BUDGET_MS}ms${target}`;
}

function formatInpFailure(
  label: string,
  inp: Awaited<ReturnType<typeof readWebVitals>>["inp"],
): string {
  const details = [
    inp.interactionTarget ? `target=${inp.interactionTarget}` : null,
    inp.interactionType ? `type=${inp.interactionType}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const suffix = details ? ` (${details})` : "";
  return `${label}: INP ${Math.round(inp.value)}ms >= ${INP_BUDGET_MS}ms${suffix}`;
}

test.describe("Core Web Vitals (LCP & INP)", () => {
  test.describe.configure({ mode: "serial" });

  test.describe("Desktop (1440×900)", () => {
    test.beforeEach(async ({ page }) => {
      await seedLoadedSession(page);
    });

    test("paints hero H1 as LCP within the 2500ms good budget on initial load", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "load" });
      await expect(page.locator("#home h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      await expect
        .poll(async () => (await readWebVitals(page)).lcp)
        .not.toBeNull();

      // Finalize LCP candidates by dispatching a trusted user input event
      await page.mouse.click(10, 10);

      const { lcp } = await readWebVitals(page, { finalize: true });
      expect(lcp).not.toBeNull();
      expect(lcp?.inHome).toBe(true);
      expect(lcp?.tagName).toBe("H1");
      expect(lcp?.value).toBeGreaterThan(0);
      expect(lcp?.value, formatLcpFailure("Desktop", lcp)).toBeLessThan(
        LCP_BUDGET_MS,
      );
    });

    test("keeps interaction latency (INP) under 200ms across FAQ toggle and CV modal open/close", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      const faqSection = page.locator("#faq");
      await faqSection.scrollIntoViewIfNeeded();
      const firstTrigger = faqSection
        .getByRole("heading", { level: 3 })
        .getByRole("button")
        .first();
      await expect(firstTrigger).toBeVisible();
      await firstTrigger.click();
      await expect(firstTrigger).toHaveAttribute("data-panel-open", "");
      await firstTrigger.click();
      await expect(firstTrigger).not.toHaveAttribute("data-panel-open", "");

      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByRole("button", { name: "View CV" }).click();
      const cvDialog = page.getByRole("dialog");
      await expect(cvDialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(cvDialog).toBeHidden();

      const { inp } = await readWebVitals(page, { finalize: true });
      expect(inp.value, formatInpFailure("Desktop FAQ + CV", inp)).toBeLessThan(
        INP_BUDGET_MS,
      );
    });

    test("keeps interaction latency (INP) under 200ms when opening and closing Case Study and Journal drawers", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      // Case Study drawer open + close
      const workSection = page.locator("#work");
      await workSection.scrollIntoViewIfNeeded();
      const firstCaseStudy = workSection.locator("article").first();
      await expect(firstCaseStudy).toBeVisible();
      await firstCaseStudy.click();

      const closePanelBtn = page.getByRole("button", { name: "Close panel" });
      await expect(closePanelBtn).toBeVisible();
      await closePanelBtn.click();
      await expect(closePanelBtn).toBeHidden();

      // Journal drawer open + close
      const journalSection = page.locator("#journal");
      await journalSection.scrollIntoViewIfNeeded();
      const firstArticle = journalSection.locator("article").first();
      await expect(firstArticle).toBeVisible();
      await firstArticle.click();

      await expect(closePanelBtn).toBeVisible();
      await closePanelBtn.click();
      await expect(closePanelBtn).toBeHidden();

      const { inp } = await readWebVitals(page, { finalize: true });
      expect(inp.value, formatInpFailure("Desktop drawers", inp)).toBeLessThan(
        INP_BUDGET_MS,
      );
    });

    test("renders imported BPMN SVG models cleanly and keeps INP under 200ms across topic switch and lightbox open/close", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      const processes = page.locator("#processes");
      await processes.scrollIntoViewIfNeeded();

      const cardImg = processes.locator('img[src$=".webp"]').first();
      await expect(cardImg).toBeVisible();
      await expect
        .poll(() =>
          cardImg.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        )
        .toBe(true);

      // Switch BPMN process topic tab
      const secondTab = processes.getByRole("tab").nth(1);
      await secondTab.click();
      await expect(secondTab).toHaveAttribute("aria-selected", "true");
      await expect
        .poll(() =>
          cardImg.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        )
        .toBe(true);

      // Open Process Lightbox with imported BPMN SVG and close via Escape
      const zoomTrigger = processes
        .locator('button[aria-label^="Zoom diagram:"]')
        .first();
      await expect(zoomTrigger).toBeVisible();
      await zoomTrigger.click();

      const lightboxDialog = page.getByRole("dialog");
      await expect(lightboxDialog).toBeVisible();
      const lightboxImg = lightboxDialog.locator('img[src$=".svg"]').first();
      await expect(lightboxImg).toBeVisible();
      await expect
        .poll(() =>
          lightboxImg.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        )
        .toBe(true);

      await page.keyboard.press("Escape");
      await expect(lightboxDialog).toBeHidden();

      const { inp } = await readWebVitals(page, { finalize: true });
      expect(inp.value, formatInpFailure("Desktop BPMN", inp)).toBeLessThan(
        INP_BUDGET_MS,
      );
    });
  });

  test.describe("Mobile (375×812, 4x CPU slowdown)", () => {
    test.use({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      isMobile: true,
    });

    test.beforeEach(async ({ page, context }) => {
      await seedLoadedSession(page);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    });

    test("paints hero H1 as LCP within 2500ms on mobile under 4x CPU slowdown", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "load" });
      await expect(page.locator("#home h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      await expect
        .poll(async () => (await readWebVitals(page)).lcp)
        .not.toBeNull();

      // Finalize LCP candidates with a trusted user tap
      await page.touchscreen.tap(10, 10);

      const { lcp } = await readWebVitals(page, { finalize: true });
      expect(lcp).not.toBeNull();
      expect(lcp?.inHome).toBe(true);
      expect(lcp?.tagName).toBe("H1");
      expect(lcp?.value).toBeGreaterThan(0);
      expect(lcp?.value, formatLcpFailure("Mobile", lcp)).toBeLessThan(
        LCP_BUDGET_MS,
      );
    });

    test("keeps INP under 200ms on mobile (4x CPU) when opening and closing the mobile menu", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      const openMenuBtn = page.getByRole("button", { name: "Open menu" });
      await expect(openMenuBtn).toBeVisible();
      await openMenuBtn.tap();

      const mobilePanel = page.locator("#mobile-nav-panel");
      await expect(mobilePanel).toBeVisible();

      const closeMenuBtn = page.getByRole("button", { name: "Close menu" });
      await closeMenuBtn.tap();
      await expect(mobilePanel).toBeHidden();

      const { inp } = await readWebVitals(page, { finalize: true });
      expect(inp.value, formatInpFailure("Mobile menu", inp)).toBeLessThan(
        INP_BUDGET_MS,
      );
    });

    test("keeps INP under 200ms on mobile (4x CPU) when opening and closing the Case Study drawer", async ({
      page,
    }) => {
      await installWebVitals(page);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      const workSection = page.locator("#work");
      await workSection.scrollIntoViewIfNeeded();
      const firstCaseStudy = workSection.locator("article").first();
      await expect(firstCaseStudy).toBeVisible();
      await firstCaseStudy.tap();

      const closePanelBtn = page.getByRole("button", { name: "Close panel" });
      await expect(closePanelBtn).toBeVisible();
      await closePanelBtn.tap();
      await expect(closePanelBtn).toBeHidden();

      const { inp } = await readWebVitals(page, { finalize: true });
      expect(
        inp.value,
        formatInpFailure("Mobile Case Study drawer", inp),
      ).toBeLessThan(INP_BUDGET_MS);
    });
  });
});
