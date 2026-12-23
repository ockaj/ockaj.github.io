function isSizeArray(
  value: readonly ResizeObserverSize[] | ResizeObserverSize,
): value is readonly ResizeObserverSize[] {
  return Array.isArray(value);
}

export function getResizeEntryDimensions(entry?: ResizeObserverEntry | null): {
  width: number;
  height: number;
} {
  if (!entry) return { width: 0, height: 0 };

  if (entry.borderBoxSize) {
    const rawBorderBox: readonly ResizeObserverSize[] | ResizeObserverSize =
      entry.borderBoxSize;
    const borderBox = isSizeArray(rawBorderBox)
      ? rawBorderBox[0]
      : rawBorderBox;
    if (borderBox && borderBox.inlineSize > 0 && borderBox.blockSize > 0) {
      return { width: borderBox.inlineSize, height: borderBox.blockSize };
    }
  }

  return {
    width: entry.contentRect?.width ?? 0,
    height: entry.contentRect?.height ?? 0,
  };
}
