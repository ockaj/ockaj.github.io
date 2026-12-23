export function getResizeEntryDimensions(entry?: ResizeObserverEntry | null): {
  width: number;
  height: number;
} {
  if (!entry) return { width: 0, height: 0 };

  if (entry.borderBoxSize) {
    const borderBox = Array.isArray(entry.borderBoxSize)
      ? entry.borderBoxSize[0]
      : entry.borderBoxSize;
    if (borderBox && borderBox.inlineSize > 0 && borderBox.blockSize > 0) {
      return { width: borderBox.inlineSize, height: borderBox.blockSize };
    }
  }

  return {
    width: entry.contentRect?.width ?? 0,
    height: entry.contentRect?.height ?? 0,
  };
}
