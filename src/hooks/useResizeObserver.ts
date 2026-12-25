import { useEffect, useEffectEvent, type RefObject } from "react";

type ResizeCallback = (entry: ResizeObserverEntry) => void;

const callbacks = new Map<Element, Set<ResizeCallback>>();
const pendingEntries = new Map<Element, ResizeObserverEntry>();
let observerInstance: ResizeObserver | null = null;
let pendingRafId: number | null = null;

function flushPendingEntries(): void {
  pendingRafId = null;
  if (pendingEntries.size === 0) return;

  const batch = Array.from(pendingEntries.values());
  pendingEntries.clear();

  for (const entry of batch) {
    const cbs = callbacks.get(entry.target);
    if (cbs) {
      for (const cb of cbs) {
        cb(entry);
      }
    }
  }
}

function getObserver(): ResizeObserver | null {
  if (typeof window === "undefined" || typeof ResizeObserver === "undefined") {
    return null;
  }
  if (!observerInstance) {
    observerInstance = new ResizeObserver((entries) => {
      for (const entry of entries) {
        pendingEntries.set(entry.target, entry);
      }
      // Coalesce into one requestAnimationFrame per frame to avoid loop errors
      if (pendingRafId === null) {
        pendingRafId = requestAnimationFrame(flushPendingEntries);
      }
    });
  }
  return observerInstance;
}

export function subscribeResizeObserver(
  target: Element | null,
  callback: ResizeCallback,
): () => void {
  if (!target) {
    return () => {
      /* no-op cleanup when target is null */
    };
  }
  const observer = getObserver();
  if (!observer) {
    return () => {
      /* no-op SSR cleanup */
    };
  }

  let cbs = callbacks.get(target);
  if (!cbs) {
    cbs = new Set();
    callbacks.set(target, cbs);
    observer.observe(target);
  }
  cbs.add(callback);

  return () => {
    const currentCbs = callbacks.get(target);
    if (!currentCbs) return;

    currentCbs.delete(callback);
    if (currentCbs.size === 0) {
      callbacks.delete(target);
      pendingEntries.delete(target);
      observer.unobserve(target);
      if (callbacks.size === 0 && observerInstance) {
        if (
          pendingRafId !== null &&
          typeof cancelAnimationFrame === "function"
        ) {
          cancelAnimationFrame(pendingRafId);
        }
        pendingRafId = null;
        pendingEntries.clear();
        observerInstance.disconnect();
        observerInstance = null;
      }
    }
  };
}

export function useResizeObserver<T extends Element = Element>(
  element: T | null | RefObject<T | null>,
  callback: ResizeCallback,
) {
  const onResize = useEffectEvent(callback);

  useEffect(() => {
    const target = element && "current" in element ? element.current : element;
    if (!target) return;
    return subscribeResizeObserver(target, (entry) => onResize(entry));
  }, [element]);
}
