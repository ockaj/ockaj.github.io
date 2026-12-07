import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { isConnectionConstrained, getConnectionRootMargin } from "../connection";

describe("connection utilities and adaptive network heuristics", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("isConnectionConstrained", () => {
    it.each([
      [{ saveData: true, effectiveType: "4g" }, true, "saveData is enabled"],
      [{ saveData: false, effectiveType: "slow-2g" }, true, "effectiveType is slow-2g"],
      [{ saveData: false, effectiveType: "2g" }, true, "effectiveType is 2g"],
      [{ saveData: false, effectiveType: "3g" }, false, "effectiveType is 3g"],
    ])("returns %s when %s", (connectionMock, expected, _description) => {
      vi.stubGlobal("navigator", { connection: connectionMock });
      expect(isConnectionConstrained()).toBe(expected);
    });

    it("returns false in SSR environments where navigator is undefined", () => {
      vi.stubGlobal("navigator", undefined);
      expect(isConnectionConstrained()).toBe(false);
    });
  });

  describe("getConnectionRootMargin", () => {
    it.each([
      [{ saveData: true }, "400px 0px", "saveData is true"],
      [{ effectiveType: "3g" }, "800px 0px", "effectiveType is 3g"],
      [{ effectiveType: "4g" }, "1200px 0px", "effectiveType is 4g"],
    ])("returns '%s' when %s", (connectionMock, expectedMargin, _description) => {
      vi.stubGlobal("navigator", { connection: connectionMock });
      expect(getConnectionRootMargin()).toBe(expectedMargin);
    });

    it("falls back to default 1200px margin when navigator.connection is missing or navigator is undefined", () => {
      vi.stubGlobal("navigator", {});
      expect(getConnectionRootMargin()).toBe("1200px 0px");

      vi.stubGlobal("navigator", undefined);
      expect(getConnectionRootMargin()).toBe("1200px 0px");
    });
  });
});
