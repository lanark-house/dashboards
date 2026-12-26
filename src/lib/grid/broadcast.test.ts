import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createBroadcast } from "./broadcast";

interface Data {
  value: number;
  fetchedAt: string;
}

describe("createBroadcast", () => {
  let value = 1;
  let builds = 0;
  const build = async (): Promise<Data> => ({
    value,
    fetchedAt: String(++builds),
  });

  beforeEach(() => {
    vi.useFakeTimers();
    value = 1;
    builds = 0;
  });
  afterEach(() => vi.useRealTimers());

  it("sends current data on subscribe, then folds changes together", async () => {
    const broadcast = createBroadcast({ build, coalesceMs: 100 });
    const listener = vi.fn();
    broadcast.subscribe(listener);
    await vi.advanceTimersByTimeAsync(100);
    expect(listener).toHaveBeenCalledTimes(1);

    value = 2;
    broadcast.notify();
    broadcast.notify();
    await vi.advanceTimersByTimeAsync(100);
    expect(builds).toBe(2);
    expect(listener.mock.lastCall?.[0]).toMatchObject({ value: 2 });
  });

  it("stays quiet when a rebuild changes nothing, but serves newcomers", async () => {
    const broadcast = createBroadcast({ build, coalesceMs: 100 });
    const first = vi.fn();
    const second = vi.fn();
    broadcast.subscribe(first);
    await vi.advanceTimersByTimeAsync(100);
    broadcast.subscribe(second);
    await vi.advanceTimersByTimeAsync(100);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("rebuilds for a change that arrives mid-build", async () => {
    const finishers: ((data: Data) => void)[] = [];
    const broadcast = createBroadcast<Data>({
      build: () => new Promise((resolve) => finishers.push(resolve)),
      coalesceMs: 100,
    });
    const listener = vi.fn();
    broadcast.subscribe(listener);
    await vi.advanceTimersByTimeAsync(100);
    broadcast.notify();
    finishers[0]({ value: 1, fetchedAt: "" });
    await vi.advanceTimersByTimeAsync(100);
    finishers[1]({ value: 2, fetchedAt: "" });
    await vi.advanceTimersByTimeAsync(0);
    expect(listener.mock.calls.map(([data]) => data.value)).toEqual([1, 2]);
  });

  it("survives a failed build and does no work without listeners", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const flaky = vi.fn(build).mockRejectedValueOnce(new Error("down"));
    const broadcast = createBroadcast({ build: flaky, coalesceMs: 100 });
    const listener = vi.fn();
    const unsubscribe = broadcast.subscribe(listener);
    await vi.advanceTimersByTimeAsync(100);
    expect(listener).not.toHaveBeenCalled();
    broadcast.notify();
    await vi.advanceTimersByTimeAsync(100);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    broadcast.notify();
    await vi.advanceTimersByTimeAsync(100);
    expect(flaky).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });
});
