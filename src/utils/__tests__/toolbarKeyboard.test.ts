import { describe, it, expect, vi, afterEach } from "vitest";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { handleToolbarKeyDown } from "../toolbarKeyboard";

interface MockItem {
  label: string;
  isToolbarItem: boolean;
  disabled: boolean;
  matches: (selector: string) => boolean;
  focus: ReturnType<typeof vi.fn>;
}

function createMockItem(
  label: string,
  options: { isToolbarItem?: boolean; disabled?: boolean } = {},
): MockItem {
  const { isToolbarItem = true, disabled = false } = options;
  return {
    label,
    isToolbarItem,
    disabled,
    matches: (selector: string) =>
      selector === "[data-toolbar-item]" && isToolbarItem,
    focus: vi.fn(),
  };
}

function createToolbarFixture(direction: "ltr" | "rtl" = "ltr") {
  const first = createMockItem("Zoom In");
  const disabled = createMockItem("Disabled", { disabled: true });
  const middle = createMockItem("Zoom Out");
  const last = createMockItem("Close");
  const embeddedInput = createMockItem("Search", { isToolbarItem: false });

  const allItems = [first, disabled, middle, last, embeddedInput];
  const toolbar = {
    direction,
    querySelectorAll: () =>
      allItems.filter((item) => item.isToolbarItem && !item.disabled),
  } as unknown as HTMLElement;

  vi.stubGlobal("getComputedStyle", () => ({ direction }));

  return { toolbar, first, disabled, middle, last, embeddedInput };
}

function fireKey(
  toolbar: HTMLElement,
  target: MockItem,
  key: string,
): { prevented: boolean } {
  const preventDefault = vi.fn();
  const event = {
    key,
    target,
    currentTarget: toolbar,
    defaultPrevented: false,
    preventDefault,
  } as unknown as ReactKeyboardEvent<HTMLElement>;
  handleToolbarKeyDown(event);
  return { prevented: preventDefault.mock.calls.length > 0 };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("handleToolbarKeyDown", () => {
  it("moves focus across enabled toolbar items and skips disabled controls", () => {
    const { toolbar, first, middle, last } = createToolbarFixture("ltr");

    expect(fireKey(toolbar, first, "ArrowRight").prevented).toBe(true);
    expect(middle.focus).toHaveBeenCalledOnce();

    expect(fireKey(toolbar, middle, "End").prevented).toBe(true);
    expect(last.focus).toHaveBeenCalledOnce();

    expect(fireKey(toolbar, last, "Home").prevented).toBe(true);
    expect(first.focus).toHaveBeenCalledOnce();
  });

  it("reverses arrow direction in RTL toolbars", () => {
    const { toolbar, first, middle } = createToolbarFixture("rtl");

    expect(fireKey(toolbar, first, "ArrowLeft").prevented).toBe(true);
    expect(middle.focus).toHaveBeenCalledOnce();

    expect(fireKey(toolbar, middle, "ArrowRight").prevented).toBe(true);
    expect(first.focus).toHaveBeenCalledOnce();
  });

  it("ignores non-toolbar controls like embedded inputs", () => {
    const { toolbar, embeddedInput, first, middle, last } =
      createToolbarFixture("ltr");

    expect(fireKey(toolbar, embeddedInput, "ArrowLeft").prevented).toBe(false);
    expect(first.focus).not.toHaveBeenCalled();
    expect(middle.focus).not.toHaveBeenCalled();
    expect(last.focus).not.toHaveBeenCalled();
  });
});
