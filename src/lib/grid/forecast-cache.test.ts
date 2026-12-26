import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createForecastCache } from "./forecast-cache";

const setup = (load: () => Promise<string | null>) => {
  const onRefresh = vi.fn();
  const cache = createForecastCache({
    load,
    onRefresh,
    ttlMs: 1_000,
    holdMs: 10_000,
    retryMs: 100,
  });
  return { cache, onRefresh };
};

describe("createForecastCache", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("loads once and serves from memory until the ttl", async () => {
    const load = vi.fn().mockResolvedValue("a");
    const { cache } = setup(load);
    expect(await Promise.all([cache.get(), cache.get()])).toEqual(["a", "a"]);
    vi.advanceTimersByTime(999);
    await cache.get();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("refreshes behind the held forecast when invalidated", async () => {
    const load = vi.fn().mockResolvedValueOnce("a").mockResolvedValue("b");
    const { cache, onRefresh } = setup(load);
    await cache.get();
    expect(onRefresh).not.toHaveBeenCalled();
    cache.invalidate();
    expect(await cache.get()).toBe("a");
    await vi.advanceTimersByTimeAsync(0);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(await cache.get()).toBe("b");
  });

  it("refreshes again when invalidated during a load", async () => {
    let finish: (value: string) => void = () => {};
    const load = vi
      .fn()
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      .mockResolvedValue("new");
    const { cache } = setup(load);
    const first = cache.get();
    cache.invalidate();
    finish("old");
    expect(await first).toBe("old");
    await cache.get();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("holds the forecast through failures, spaces retries, and lets go in time", async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce("a")
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue(null);
    const { cache } = setup(load);
    await cache.get();
    vi.advanceTimersByTime(1_000);
    expect(await cache.get()).toBe("a");
    await vi.advanceTimersByTimeAsync(99);
    expect(await cache.get()).toBe("a");
    expect(load).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(10_000);
    expect(await cache.get()).toBeNull();
  });
});
