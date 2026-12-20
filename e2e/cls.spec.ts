import { test, expect, skipLoadingScreen } from "./fixtures";
import { installWebVitals, readWebVitals } from "./webVitals";

const CLS_BUDGET = 0.05;

function formatClsFailure(
  label: string,
  cls: Awaited<ReturnType<typeof readWebVitals>>["cls"],
): string {
  const details = [
    cls.largestShiftTarget ? `target=${cls.largestShiftTarget}` : null,
    cls.largestShiftValue != null
      ? `largestShift=${cls.largestShiftValue.toFixed(4)}`
      : null,
    cls.loadState ? `loadState=${cls.loadState}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const suffix = details ? ` (${details})` : "";
  return `${label}: CLS ${cls.value.toFixed(4)} >= ${CLS_BUDGET}${suffix}`;
}

async function assertFullFlowCls(
  page: import("@playwright/test").Page,
): Promise<void> {
  await installWebVitals(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await skipLoadingScreen(page);

  const initial = await readWebVitals(page);
  expect(
    initial.cls.value,
    formatClsFailure("Initial load", initial.cls),
  ).toBeLessThan(CLS_BUDGET);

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
      await expect(section)
        .toBeInViewport({ timeout: 2000 })
        .catch(() => {});
    }
  }

  const afterScroll = await readWebVitals(page, { finalize: true });
  expect(
    afterScroll.cls.value,
    formatClsFailure("After full scroll", afterScroll.cls),
  ).toBeLessThan(CLS_BUDGET);

  // Full navigation intentionally resets `web-vitals` so cold `/#contact` anchor-jump CLS is measured independently.
  await page.goto("/#contact", { waitUntil: "load" });
  await expect(page.locator("#contact")).toBeAttached();
  await page.evaluate(() => document.fonts.ready);

  const afterAnchorJump = await readWebVitals(page, { finalize: true });
  expect(
    afterAnchorJump.cls.value,
    formatClsFailure("Anchor jump (/#contact)", afterAnchorJump.cls),
  ).toBeLessThan(CLS_BUDGET);
}

test.describe("Cumulative Layout Shift (CLS)", () => {
  test.describe.configure({ mode: "serial" });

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
