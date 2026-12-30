import type { Page } from "@playwright/test";
import { test, expect, seedLoadedSession } from "./fixtures";

interface BackdropBlurAuditResult {
  activeBlurCount: number;
  nestedBlurViolations: string[];
  opaqueOverlayViolations: string[];
}

interface AuditOptions {
  rootSelector?: string;
  checkOpaqueOverlays?: boolean;
  checkOpaqueContainers?: boolean;
  allowOpaqueOverlaySelectors?: readonly string[];
  requireActiveBlur?: boolean;
}

const SECTION_IDS = [
  "#work",
  "#skills",
  "#processes",
  "#journal",
  "#faq",
  "#contact",
] as const;

const DEFAULT_ALLOW_OPAQUE_OVERLAY_SELECTORS = [".drawer-scroll-edge"] as const;

async function scrollThroughAllSections(page: Page): Promise<void> {
  for (const id of SECTION_IDS) {
    const section = page.locator(id);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
  }
}

async function auditBackdropBlur(
  page: Page,
  options: AuditOptions = {},
): Promise<BackdropBlurAuditResult> {
  const {
    rootSelector,
    checkOpaqueOverlays = false,
    checkOpaqueContainers = false,
    allowOpaqueOverlaySelectors = DEFAULT_ALLOW_OPAQUE_OVERLAY_SELECTORS,
  } = options;

  return page.evaluate(
    ({
      scopeSelector,
      shouldCheckOpaque,
      shouldCheckOpaqueContainers,
      allowedSelectors,
    }) => {
      const BLUR_REGEX = /blur\((?!0(?:px|rem|em|%)?\))/i;
      const OVERLAY_ROOT_SELECTOR =
        '[role="dialog"], [role="alertdialog"], .drawer-popup';
      const STRUCTURAL_TAGS = new Set([
        "HTML",
        "BODY",
        "MAIN",
        "SECTION",
        "HEADER",
        "FOOTER",
      ]);
      const PSEUDOS = [
        "::before",
        "::after",
        "::scroll-button(inline-start)",
        "::scroll-button(inline-end)",
      ] as const;

      const readBackdropFilter = (cs: CSSStyleDeclaration): string =>
        cs.backdropFilter ||
        (cs as CSSStyleDeclaration & { webkitBackdropFilter?: string })
          .webkitBackdropFilter ||
        "";

      const hasActiveBlur = (cs: CSSStyleDeclaration): boolean => {
        const value = readBackdropFilter(cs);
        return Boolean(value && value !== "none" && BLUR_REGEX.test(value));
      };

      const readActivePseudoBlur = (el: Element): string | null => {
        for (const pseudo of PSEUDOS) {
          try {
            const cs = getComputedStyle(el, pseudo);
            if (cs.content === "none" || cs.display === "none") continue;
            if (hasActiveBlur(cs)) {
              return `${pseudo} ${readBackdropFilter(cs)}`;
            }
          } catch {
            // Unsupported pseudo-element (e.g. ::scroll-button on older browsers)
          }
        }
        return null;
      };

      const hasElementOrPseudoBlur = (
        el: Element,
        cs: CSSStyleDeclaration,
      ): string | null => {
        if (hasActiveBlur(cs)) return readBackdropFilter(cs);
        return readActivePseudoBlur(el);
      };

      const isVisibleElement = (
        el: Element,
        cs: CSSStyleDeclaration,
      ): boolean => {
        if (el.closest("[inert], [hidden]")) return false;
        if (
          cs.display === "none" ||
          cs.visibility === "hidden" ||
          Number.parseFloat(cs.opacity) <= 0.001
        ) {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width >= 1 && rect.height >= 1;
      };

      const parseBackgroundAlpha = (color: string): number => {
        if (!color || color === "transparent") return 0;
        const slashIdx = color.lastIndexOf("/");
        if (slashIdx !== -1) {
          const raw = color
            .slice(slashIdx + 1)
            .replace(")", "")
            .trim();
          return raw.endsWith("%")
            ? Number.parseFloat(raw) / 100
            : Number.parseFloat(raw);
        }
        if (color.toLowerCase().startsWith("rgba(")) {
          const parts = color.slice(5, -1).split(",");
          return parts.length >= 4 ? Number.parseFloat(parts[3]) : 1;
        }
        if (/^(?:rgb|hsl|oklch|oklab|lab|lch|color)\(/i.test(color)) return 1;
        return 0;
      };

      const describeElement = (el: Element): string => {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? `#${el.id}` : "";
        const ariaLabel = el.getAttribute("aria-label");
        const variant = el.getAttribute("data-glass-variant");
        const parts = [`<${tag}${id}>`];
        if (variant) parts.push(`[data-glass-variant="${variant}"]`);
        if (ariaLabel) parts.push(`[aria-label="${ariaLabel}"]`);
        const text = el.textContent?.trim().replace(/\s+/g, " ").slice(0, 32);
        if (text && !ariaLabel) parts.push(`"${text}"`);
        return parts.join("");
      };

      const findBlurredAncestor = (
        el: Element,
      ): { ancestor: Element; filter: string } | null => {
        let current = el.parentElement;
        while (current && current !== document.documentElement) {
          const ancestorCs = getComputedStyle(current);
          const filter = hasElementOrPseudoBlur(current, ancestorCs);
          if (filter) return { ancestor: current, filter };
          current = current.parentElement;
        }
        return null;
      };

      const findOpaqueAncestorUntil = (
        el: Element,
        stopAt: Element | null,
        skipStructural: boolean,
      ): { ancestor: Element; bg: string } | null => {
        let current = el.parentElement;
        while (current && current !== document.documentElement) {
          const isStructural =
            skipStructural &&
            (STRUCTURAL_TAGS.has(current.tagName) || current.id === "root");
          if (!isStructural) {
            const bg = getComputedStyle(current).backgroundColor;
            if (parseBackgroundAlpha(bg) >= 0.85) {
              return { ancestor: current, bg };
            }
          }
          if (stopAt && current === stopAt) break;
          current = current.parentElement;
        }
        return null;
      };

      const checkOpaqueViolation = (
        el: Element,
        activeFilter: string,
      ): string | null => {
        if (!shouldCheckOpaque && !shouldCheckOpaqueContainers) return null;
        if (allowedSelectors.some((sel) => el.matches(sel))) return null;

        if (shouldCheckOpaque) {
          const overlayRoot = el.closest(OVERLAY_ROOT_SELECTOR);
          if (overlayRoot && overlayRoot !== el) {
            const opaqueAncestor = findOpaqueAncestorUntil(
              el,
              overlayRoot,
              false,
            );
            if (opaqueAncestor) {
              return `${describeElement(el)} (${activeFilter}) is inside opaque overlay ${describeElement(opaqueAncestor.ancestor)} (bg: ${opaqueAncestor.bg})`;
            }
          }
        }

        if (shouldCheckOpaqueContainers) {
          const opaqueContainer = findOpaqueAncestorUntil(el, null, true);
          if (opaqueContainer) {
            return `${describeElement(el)} (${activeFilter}) is inside opaque container ${describeElement(opaqueContainer.ancestor)} (bg: ${opaqueContainer.bg})`;
          }
        }

        return null;
      };

      const collectScanElements = (selector: string | undefined): Element[] => {
        if (!selector) return [...document.body.querySelectorAll("*")];
        const elements = new Set<Element>();
        for (const scanRoot of document.querySelectorAll(selector)) {
          elements.add(scanRoot);
          for (const el of scanRoot.querySelectorAll("*")) {
            elements.add(el);
          }
        }
        return [...elements];
      };

      const root = document.documentElement;
      const prevGpu = root.dataset.gpu;
      let noTransitionStyle: HTMLStyleElement | null = null;
      if (prevGpu === "software") {
        noTransitionStyle = document.createElement("style");
        noTransitionStyle.textContent =
          "*, *::before, *::after { transition: none !important; }";
        document.head.append(noTransitionStyle);
        delete root.dataset.gpu;
        root.getBoundingClientRect();
      }

      try {
        let activeBlurCount = 0;
        const nestedBlurViolations: string[] = [];
        const opaqueOverlayViolations: string[] = [];

        for (const el of collectScanElements(scopeSelector)) {
          const cs = getComputedStyle(el);
          if (!isVisibleElement(el, cs)) continue;

          const activeFilter = hasElementOrPseudoBlur(el, cs);
          if (!activeFilter) continue;

          activeBlurCount++;

          const blurredAncestor = findBlurredAncestor(el);
          if (blurredAncestor) {
            nestedBlurViolations.push(
              `${describeElement(el)} (${activeFilter}) is nested inside ${describeElement(blurredAncestor.ancestor)} (${blurredAncestor.filter})`,
            );
          }

          const opaqueViolation = checkOpaqueViolation(el, activeFilter);
          if (opaqueViolation) {
            opaqueOverlayViolations.push(opaqueViolation);
          }
        }

        return {
          activeBlurCount,
          nestedBlurViolations,
          opaqueOverlayViolations,
        };
      } finally {
        if (prevGpu !== undefined) {
          root.dataset.gpu = prevGpu;
        }
        noTransitionStyle?.remove();
      }
    },
    {
      scopeSelector: rootSelector,
      shouldCheckOpaque: checkOpaqueOverlays,
      shouldCheckOpaqueContainers: checkOpaqueContainers,
      allowedSelectors: [...allowOpaqueOverlaySelectors],
    },
  );
}

async function expectCleanBackdropBlur(
  page: Page,
  contextLabel: string,
  options: AuditOptions = {},
): Promise<void> {
  const {
    requireActiveBlur = false,
    checkOpaqueOverlays = false,
    checkOpaqueContainers = false,
  } = options;
  const result = await auditBackdropBlur(page, options);

  if (requireActiveBlur) {
    expect(
      result.activeBlurCount,
      `${contextLabel}: expected at least one active backdrop-filter blur (guard against silent software-GPU disablement)`,
    ).toBeGreaterThan(0);
  }

  expect(
    result.nestedBlurViolations,
    `${contextLabel} nested backdrop-filter violations:\n${result.nestedBlurViolations.join("\n")}`,
  ).toEqual([]);

  if (checkOpaqueOverlays || checkOpaqueContainers) {
    expect(
      result.opaqueOverlayViolations,
      `${contextLabel} opaque-surface backdrop-filter violations:\n${result.opaqueOverlayViolations.join("\n")}`,
    ).toEqual([]);
  }
}

async function expandFirstFaqItem(page: Page): Promise<void> {
  const faqSection = page.locator("#faq");
  await faqSection.scrollIntoViewIfNeeded();
  const firstTrigger = faqSection
    .getByRole("heading", { level: 3 })
    .getByRole("button")
    .first();
  await expect(firstTrigger).toBeVisible();
  await firstTrigger.click();
  await expect(firstTrigger).toHaveAttribute("data-panel-open", "");
}

async function auditCvModal(
  page: Page,
  label: string,
  overlayScope: string,
  expectTabs: boolean,
): Promise<void> {
  await page.goto("/#cv", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#modal-title")).toBeVisible();
  const cvDialog = page
    .getByRole("dialog")
    .filter({ has: page.locator("#modal-title") });
  await expect(cvDialog).toBeVisible();
  await expectCleanBackdropBlur(page, `${label} CV Modal (initial)`, {
    rootSelector: overlayScope,
    checkOpaqueOverlays: true,
  });

  if (expectTabs) {
    const interactiveTab = cvDialog.getByRole("tab", { name: /Interactive/i });
    await expect(interactiveTab).toBeVisible();
    await interactiveTab.click();
    await expectCleanBackdropBlur(page, `${label} CV Modal (Interactive)`, {
      rootSelector: overlayScope,
      checkOpaqueOverlays: true,
    });
  }

  await cvDialog.getByRole("button", { name: /Close/i }).click();
  await expect(cvDialog).toBeHidden();
}

async function auditBpmnOverlay(
  page: Page,
  label: string,
  overlayScope: string,
  enabled: boolean,
): Promise<void> {
  if (!enabled) return;
  await page.evaluate(() => {
    window.location.hash = "#bpmn";
  });
  const bpmnDialog = page.getByRole("dialog", {
    name: "Portfolio Process Map",
  });
  await expect(bpmnDialog).toBeVisible();
  await expectCleanBackdropBlur(page, `${label} BPMN Overlay`, {
    rootSelector: overlayScope,
    checkOpaqueOverlays: true,
  });
  await page.keyboard.press("Escape");
  await expect(bpmnDialog).toBeHidden();
}

async function auditTulipsOverlay(
  page: Page,
  label: string,
  overlayScope: string,
): Promise<void> {
  await page.evaluate(() => {
    window.location.hash = "#bpmn-process";
  });
  const closeTulipsBtn = page.getByRole("button", { name: "Zatvoriť" });
  await expect(closeTulipsBtn).toBeVisible();
  await expectCleanBackdropBlur(page, `${label} Tulips Overlay`, {
    rootSelector: overlayScope,
    checkOpaqueOverlays: true,
  });
  await page.keyboard.press("Escape");
  await expect(closeTulipsBtn).toBeHidden();
}

async function auditModalsAndDrawers(
  page: Page,
  label: string,
  options: {
    expectCvTabs: boolean;
    expectBpmn: boolean;
    expectInfoSheet?: boolean;
  },
): Promise<number> {
  const overlayScope = '[role="dialog"], [role="alertdialog"], .drawer-popup';
  let auditedCount = 0;

  await auditCvModal(page, label, overlayScope, options.expectCvTabs);
  auditedCount++;

  // Case Study Drawer
  await page.evaluate(() => {
    window.location.hash = "#case-study-1";
  });
  const closePanelBtn = page.getByRole("button", { name: "Close panel" });
  await expect(closePanelBtn).toBeVisible();
  await expectCleanBackdropBlur(page, `${label} Case Study Drawer`, {
    rootSelector: overlayScope,
    checkOpaqueOverlays: true,
  });
  auditedCount++;
  await closePanelBtn.click();
  await expect(closePanelBtn).toBeHidden();

  // Journal Drawer
  await page.evaluate(() => {
    window.location.hash = "#article-bpmn-traps";
  });
  await expect(closePanelBtn).toBeVisible();
  await expectCleanBackdropBlur(page, `${label} Journal Drawer`, {
    rootSelector: overlayScope,
    checkOpaqueOverlays: true,
  });
  auditedCount++;
  await closePanelBtn.click();
  await expect(closePanelBtn).toBeHidden();

  // Process Lightbox (floating controls over zoomable canvas: check nested blur only)
  const processes = page.locator("#processes");
  await processes.scrollIntoViewIfNeeded();
  const zoomTrigger = processes
    .locator('button[aria-label^="Zoom diagram:"]')
    .first();
  await expect(zoomTrigger).toBeVisible();
  await zoomTrigger.click();
  const zoomOutBtn = page.getByRole("button", { name: /Zoom out/i });
  await expect(zoomOutBtn).toBeVisible();
  await expectCleanBackdropBlur(page, `${label} Process Lightbox`, {
    rootSelector: overlayScope,
  });
  auditedCount++;
  if (options.expectInfoSheet) {
    const infoTrigger = page.getByRole("button", {
      name: /Swipe up for details/i,
    });
    await expect(infoTrigger).toBeVisible();
    await infoTrigger.click();
    const infoSheet = page.locator("#lightbox-info-sheet");
    await expect(infoSheet).toBeVisible();
    await expectCleanBackdropBlur(
      page,
      `${label} Process Lightbox Info Sheet`,
      {
        rootSelector: "#lightbox-info-sheet",
      },
    );
    auditedCount++;
    await page.getByRole("button", { name: "Close diagram info" }).click();
    await expect(infoSheet).toBeHidden();
  }
  await page.keyboard.press("Escape");
  await expect(zoomOutBtn).toBeHidden();

  await auditBpmnOverlay(page, label, overlayScope, options.expectBpmn);
  if (options.expectBpmn) auditedCount++;

  await auditTulipsOverlay(page, label, overlayScope);
  auditedCount++;

  return auditedCount;
}

test.describe("LiquidGlass backdrop-filter DOM-tree invariants", () => {
  test("fresh visit LoadingScreen has no nested or opaque-container backdrop-filter", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const skipBtn = page.getByRole("button", { name: "Skip" });
    await expect(skipBtn).toBeVisible();

    await expectCleanBackdropBlur(page, "Desktop 1440x900 LoadingScreen", {
      checkOpaqueContainers: true,
    });
  });

  test.describe("Loaded session — Desktop & Tablet", () => {
    test.beforeEach(async ({ page }) => {
      await seedLoadedSession(page);
    });

    test("desktop (1440x900) has no nested or opaque-container backdrop-filter across all sections, expanded FAQ, and hovered tooltip", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      await scrollThroughAllSections(page);
      await expandFirstFaqItem(page);

      const tooltipTrigger = page.locator("button.cursor-help").first();
      await tooltipTrigger.scrollIntoViewIfNeeded();
      await tooltipTrigger.hover();
      await expect(
        page.locator('[data-glass-variant="elevated"][data-open]').first(),
      ).toBeVisible();

      await expectCleanBackdropBlur(
        page,
        "Desktop 1440x900 (sections + FAQ + tooltip)",
        {
          requireActiveBlur: true,
          checkOpaqueContainers: true,
        },
      );
    });

    test("tablet (768x1024) has no nested or opaque-container backdrop-filter across carousel and sections", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      await scrollThroughAllSections(page);
      await expandFirstFaqItem(page);

      await expectCleanBackdropBlur(page, "Tablet 768x1024", {
        requireActiveBlur: true,
        checkOpaqueContainers: true,
      });
    });

    test("modals and drawers have no nested or opaque-overlay backdrop-filter on Desktop 1440x900", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const audited = await auditModalsAndDrawers(page, "Desktop 1440x900", {
        expectCvTabs: true,
        expectBpmn: true,
      });
      expect(audited).toBe(6);
    });
  });

  test.describe("Mobile touch context (375x812)", () => {
    test.use({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      isMobile: true,
    });

    test("fresh visit LoadingScreen on Mobile 375x812 has no nested or opaque-container backdrop-filter", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const skipBtn = page.getByRole("button", { name: "Skip" });
      await expect(skipBtn).toBeVisible();

      await expectCleanBackdropBlur(page, "Mobile 375x812 LoadingScreen", {
        checkOpaqueContainers: true,
      });
    });

    test("mobile (375x812) has no nested or opaque-container backdrop-filter across all sections and expanded FAQ", async ({
      page,
    }) => {
      await seedLoadedSession(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      await scrollThroughAllSections(page);
      await expandFirstFaqItem(page);
      await expectCleanBackdropBlur(page, "Mobile 375x812 (main page)", {
        requireActiveBlur: true,
        checkOpaqueContainers: true,
      });
    });

    test("mobile (375x812) scrolled navbar and open mobile menu have no nested backdrop-filter", async ({
      page,
    }) => {
      await seedLoadedSession(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      // Verify scrolled navbar state (.navbar-capsule[data-scrolling="true"])
      await page.evaluate(() => window.scrollTo(0, 600));
      await expectCleanBackdropBlur(page, "Mobile 375x812 (scrolled navbar)", {
        rootSelector: "nav",
        requireActiveBlur: true,
      });

      const openMenuBtn = page.getByRole("button", { name: "Open menu" });
      await expect(openMenuBtn).toBeVisible();
      await openMenuBtn.click();
      await expect(page.locator("#mobile-nav-panel")).toBeVisible();

      await expectCleanBackdropBlur(
        page,
        "Mobile 375x812 (mobile menu & nav)",
        {
          rootSelector: "nav, #mobile-nav-panel",
          requireActiveBlur: true,
        },
      );
    });

    test("modals and drawers have no nested or opaque-overlay backdrop-filter on Mobile 375x812", async ({
      page,
    }) => {
      await seedLoadedSession(page);
      const audited = await auditModalsAndDrawers(page, "Mobile 375x812", {
        expectCvTabs: false,
        expectBpmn: false,
        expectInfoSheet: true,
      });
      expect(audited).toBe(6);
    });
  });
});
