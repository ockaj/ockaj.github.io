import { prefetch } from "quicklink";
import { isConnectionConstrained } from "./connection";

const prefetchedSet = new Set<string>();
const DEFAULT_BATCH_CONCURRENCY = 2;

/**
 * Prefetch a single static asset immediately at low priority using Quicklink
 * (`<link rel="prefetch">` in Chrome/Firefox, `fetch(..., { priority: "low" })` in Safari).
 * Deduplicates URLs and skips constrained connections (`saveData`, `2g`, `slow-2g`).
 *
 * For speculative background prefetches, schedule calls inside `requestIdle`.
 */
export async function prefetchAsset(url: string): Promise<void> {
  const normalizedUrl = url.trim();
  if (
    !normalizedUrl ||
    prefetchedSet.has(normalizedUrl) ||
    isConnectionConstrained()
  ) {
    return;
  }

  prefetchedSet.add(normalizedUrl);

  try {
    await prefetch(normalizedUrl);
  } catch {
    // Allow retries after transient offline or network failures.
    prefetchedSet.delete(normalizedUrl);
  }
}

/**
 * Warm both HTTP and off-thread image decode caches for an interactive visual
 * asset (such as a full-resolution Lightbox SVG) upon user intent signals.
 */
export function prefetchImage(url: string): void {
  if (typeof Image === "undefined") return;
  const normalizedUrl = url.trim();
  if (
    !normalizedUrl ||
    prefetchedSet.has(normalizedUrl) ||
    isConnectionConstrained()
  ) {
    return;
  }

  prefetchedSet.add(normalizedUrl);
  const img = new Image();
  img.decoding = "async";
  img.onerror = () => {
    prefetchedSet.delete(normalizedUrl);
  };
  img.src = normalizedUrl;
  if (typeof img.decode === "function") {
    void img.decode().catch(() => {
      prefetchedSet.delete(normalizedUrl);
    });
  }
}

/**
 * Prefetch a list of static assets with a concurrency cap so background fetches
 * do not saturate bandwidth or compete with critical resources.
 * Returns a cancel function that stops queued (not yet started) prefetches.
 */
export function prefetchAssets(
  urls: readonly string[],
  options?: { concurrency?: number },
): () => void {
  if (urls.length === 0 || isConnectionConstrained()) {
    return () => {};
  }

  const queue: string[] = [];
  const seen = new Set<string>();
  for (const rawUrl of urls) {
    const url = rawUrl.trim();
    if (url && !prefetchedSet.has(url) && !seen.has(url)) {
      seen.add(url);
      queue.push(url);
    }
  }
  if (queue.length === 0) {
    return () => {};
  }

  const rawConcurrency = options?.concurrency;
  const requestedConcurrency =
    typeof rawConcurrency === "number" && Number.isFinite(rawConcurrency)
      ? Math.floor(rawConcurrency)
      : DEFAULT_BATCH_CONCURRENCY;
  const concurrency = Math.max(1, Math.min(requestedConcurrency, queue.length));

  let cancelled = false;
  let index = 0;

  const runNext = (): void => {
    if (cancelled || index >= queue.length || isConnectionConstrained()) return;
    const url = queue[index++];
    void prefetchAsset(url).finally(runNext);
  };

  for (let i = 0; i < concurrency; i++) {
    runNext();
  }

  return () => {
    cancelled = true;
  };
}
