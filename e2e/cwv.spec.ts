import { test, expect, seedLoadedSession } from "./fixtures";

interface LcpEntrySummary {
  startTime: number;
  tagName: string;
  inHome: boolean;
}

interface CwvWindow extends Window {
  __lcp?: LcpEntrySummary;
  __maxInteractionMs?: number;
}

async function installInpObserver(
  page: import("@playwright/test").Page,
): Promise<void> {
  await page.addInitScript(() => {
    const win = window as CwvWindow;
    win.__maxInteractionMs = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const eventEntry = entry as PerformanceEntry & {
          interactionId?: number;
        };
        if (
          eventEntry.interactionId &&
          eventEntry.duration > (win.__maxInteractionMs ?? 0)
        ) {
          win.__maxInteractionMs = eventEntry.duration;
        }
      }
    });
    observer.observe({
      type: "event",
      buffered: true,
      durationThreshold: 16,
    } as PerformanceObserverInit);
  });
}

test.describe("Core Web Vitals (LCP & INP)", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await seedLoadedSession(page);
  });

  test("paints hero H1 as LCP within the 2500ms good budget on initial load", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const win = window as CwvWindow;
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1] as
          | (PerformanceEntry & { element?: Element | null })
          | undefined;
        if (!last) return;
        const el = last.element ?? null;
        win.__lcp = {
          startTime: last.startTime,
          tagName: el?.tagName ?? "",
          inHome: Boolean(el?.closest("#home")),
        };
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
    });

    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("#home h1")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    // Finalize LCP candidates by dispatching a user input event
    await page.mouse.click(10, 10);

    await expect
      .poll(() =>
        page.evaluate(() => (window as CwvWindow).__lcp ?? null),
      )
      .not.toBeNull();

    const lcp = await page.evaluate(() => (window as CwvWindow).__lcp);
    expect(lcp).toBeDefined();
    expect(lcp?.inHome).toBe(true);
    expect(lcp?.tagName).toBe("H1");
    expect(lcp?.startTime).toBeGreaterThan(0);
    expect(lcp?.startTime).toBeLessThan(2500);
  });

  test("keeps interaction latency (INP) under 200ms across FAQ toggle and CV modal open/close", async ({
    page,
  }) => {
    await installInpObserver(page);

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

    const maxInteractionMs = await page.evaluate(
      () => (window as CwvWindow).__maxInteractionMs ?? 0,
    );
    expect(maxInteractionMs).toBeLessThan(200);
  });

  test("keeps interaction latency (INP) under 200ms when opening and closing Case Study and Journal drawers", async ({
    page,
  }) => {
    await installInpObserver(page);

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

    const maxInteractionMs = await page.evaluate(
      () => (window as CwvWindow).__maxInteractionMs ?? 0,
    );
    expect(maxInteractionMs).toBeLessThan(200);
  });

  test("renders imported BPMN SVG models cleanly and keeps INP under 200ms across topic switch and lightbox open/close", async ({
    page,
  }) => {
    await installInpObserver(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#main-content")).toBeVisible();

    const processes = page.locator("#processes");
    await processes.scrollIntoViewIfNeeded();

    const cardImg = processes.locator('img[src$=".svg"]').first();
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

    const maxInteractionMs = await page.evaluate(
      () => (window as CwvWindow).__maxInteractionMs ?? 0,
    );
    expect(maxInteractionMs).toBeLessThan(200);
  });
});
