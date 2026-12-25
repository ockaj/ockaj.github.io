import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prefetchMock = vi.fn();
const isConnectionConstrainedMock = vi.fn(() => false);

vi.mock("quicklink", () => ({
  prefetch: prefetchMock,
}));

vi.mock("../connection", () => ({
  isConnectionConstrained: isConnectionConstrainedMock,
}));

async function loadQuicklinkModule() {
  vi.resetModules();
  return import("../quicklink");
}

function createDeferred() {
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("quicklink prefetch helpers", () => {
  beforeEach(() => {
    prefetchMock.mockReset();
    isConnectionConstrainedMock.mockReset();
    isConnectionConstrainedMock.mockReturnValue(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("enforces concurrency cap, deduplicates inputs, and drains remaining queued URLs", async () => {
    const { prefetchAssets } = await loadQuicklinkModule();
    const deferreds = [
      createDeferred(),
      createDeferred(),
      createDeferred(),
      createDeferred(),
    ];
    let callIdx = 0;
    prefetchMock.mockImplementation(() => deferreds[callIdx++].promise);

    prefetchAssets(["/a.svg", "/a.svg", "   ", "/b.svg", "/c.svg", "/d.svg"], {
      concurrency: Number.NaN,
    });

    expect(prefetchMock).toHaveBeenCalledTimes(2);
    expect(prefetchMock).toHaveBeenNthCalledWith(1, "/a.svg");
    expect(prefetchMock).toHaveBeenNthCalledWith(2, "/b.svg");

    deferreds[0].resolve();
    await vi.waitFor(() => {
      expect(prefetchMock).toHaveBeenCalledTimes(3);
    });
    expect(prefetchMock).toHaveBeenNthCalledWith(3, "/c.svg");

    deferreds[1].resolve();
    await vi.waitFor(() => {
      expect(prefetchMock).toHaveBeenCalledTimes(4);
    });
    expect(prefetchMock).toHaveBeenNthCalledWith(4, "/d.svg");
  });

  it("stops queued prefetches on cancel() and allows remount to resume only unstarted URLs", async () => {
    const { prefetchAssets } = await loadQuicklinkModule();
    const first = createDeferred();
    const second = createDeferred();
    prefetchMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
      .mockResolvedValue(undefined);

    const urls = ["/1.svg", "/2.svg", "/3.svg", "/4.svg"];
    const cancel = prefetchAssets(urls, { concurrency: 2 });

    expect(prefetchMock).toHaveBeenCalledTimes(2);
    cancel();

    first.resolve();
    second.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(prefetchMock).toHaveBeenCalledTimes(2);

    // Remounting resumes only the unstarted items without re-prefetching /1.svg or /2.svg
    prefetchAssets(urls, { concurrency: 2 });
    await vi.waitFor(() => {
      expect(prefetchMock).toHaveBeenCalledTimes(4);
    });
    expect(prefetchMock).toHaveBeenNthCalledWith(3, "/3.svg");
    expect(prefetchMock).toHaveBeenNthCalledWith(4, "/4.svg");
  });

  it("continues draining the queue when a prefetch rejects or throws synchronously", async () => {
    const { prefetchAssets } = await loadQuicklinkModule();
    prefetchMock
      .mockImplementationOnce(() => {
        throw new TypeError("Invalid URL");
      })
      .mockRejectedValueOnce(new Error("404"))
      .mockResolvedValueOnce(undefined);

    prefetchAssets(["/bad", "/missing.svg", "/ok.svg"], { concurrency: 1 });

    await vi.waitFor(() => {
      expect(prefetchMock).toHaveBeenCalledTimes(3);
    });
    expect(prefetchMock).toHaveBeenNthCalledWith(3, "/ok.svg");
  });

  it("halts mid-batch when connection becomes constrained without poisoning the deduplication set", async () => {
    const { prefetchAsset, prefetchAssets } = await loadQuicklinkModule();
    const first = createDeferred();
    prefetchMock
      .mockReturnValueOnce(first.promise)
      .mockResolvedValue(undefined);

    prefetchAssets(["/1.svg", "/2.svg"], { concurrency: 1 });
    expect(prefetchMock).toHaveBeenCalledTimes(1);

    // Network degrades mid-batch: /2.svg must not start and must not be marked prefetched
    isConnectionConstrainedMock.mockReturnValue(true);
    first.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(prefetchMock).toHaveBeenCalledTimes(1);

    // Network recovers: /2.svg can still be prefetched once, then deduplicated
    isConnectionConstrainedMock.mockReturnValue(false);
    await prefetchAsset("/2.svg");
    expect(prefetchMock).toHaveBeenCalledTimes(2);
    expect(prefetchMock).toHaveBeenNthCalledWith(2, "/2.svg");

    await prefetchAsset("/2.svg");
    expect(prefetchMock).toHaveBeenCalledTimes(2);
  });

  it("evicts failed URLs from deduplication set so transient network errors can be retried", async () => {
    const { prefetchAsset } = await loadQuicklinkModule();
    prefetchMock
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(undefined);

    await prefetchAsset("/retry.svg");
    expect(prefetchMock).toHaveBeenCalledTimes(1);

    await prefetchAsset("/retry.svg");
    expect(prefetchMock).toHaveBeenCalledTimes(2);

    // Once succeeded, subsequent calls are deduplicated
    await prefetchAsset("/retry.svg");
    expect(prefetchMock).toHaveBeenCalledTimes(2);
  });
});
