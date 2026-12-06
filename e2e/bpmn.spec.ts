import { test, expect, seedLoadedSession } from "./fixtures";

test.describe("BPMN Hotkey, Footer Trigger, Diagram & Mobile Guard", () => {
  test("opens process map dialog via B-P-M-N hotkey and navigates via SVG task node", async ({
    page,
  }) => {
    await seedLoadedSession(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("#main-content")).toBeVisible();

    await page.locator("body").click();
    await page.keyboard.press("b");
    await page.keyboard.press("p");
    await page.keyboard.press("m");
    await page.keyboard.press("n");

    const dialog = page.getByRole("dialog", {
      name: "Portfolio Process Map",
    });
    await expect(dialog).toBeVisible();

    const taskNode = page.locator("svg g[aria-label*='Navigate']").first();
    await expect(taskNode).toBeVisible();
    await taskNode.click();

    await expect(page).not.toHaveURL(/#bpmn/);
  });

  test("opens process map dialog via desktop footer Process Map button", async ({
    page,
  }) => {
    await seedLoadedSession(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("#main-content")).toBeVisible();

    const footerBtn = page.getByRole("button", {
      name: "Open portfolio BPMN process map",
    });
    await footerBtn.scrollIntoViewIfNeeded();
    await expect(footerBtn).toBeVisible();
    await footerBtn.click();

    const dialog = page.getByRole("dialog", {
      name: "Portfolio Process Map",
    });
    await expect(dialog).toBeVisible();
  });

  test.describe("Mobile viewport guard", () => {
    test.use({ viewport: { width: 375, height: 667 } });

    test("dismisses #bpmn and redirects to #home on mobile", async ({
      page,
    }) => {
      await seedLoadedSession(page);
      await page.goto("/#bpmn", { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/#home$|\/$/);
    });
  });
});
