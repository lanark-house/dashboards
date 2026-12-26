import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createPolledFeed, loadEnvelope } from "./polled-feed";

const answer = (body: unknown) =>
  Promise.resolve({ json: () => Promise.resolve(body) });

describe("createPolledFeed", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("holds the last good data through failures and recovers on its own", async () => {
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(answer({ status: "success", data: { n: 1 } }))
      .mockRejectedValueOnce(new Error("network down"))
      .mockReturnValueOnce(answer({ status: "unavailable", data: null }))
      .mockReturnValueOnce(answer({ status: "success", data: { n: 2 } }));
    vi.stubGlobal("fetch", fetchMock);
    const feed = createPolledFeed({
      load: () => loadEnvelope<{ n: number }>("/api/grid"),
      intervalMs: 1000,
    });

    const stop = feed.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(feed.getSnapshot()).toEqual({ data: { n: 1 }, stale: false });

    await vi.advanceTimersByTimeAsync(1000); // fetch rejects
    expect(feed.getSnapshot()).toEqual({ data: { n: 1 }, stale: true });
    await vi.advanceTimersByTimeAsync(1000); // source unavailable
    expect(feed.getSnapshot()).toEqual({ data: { n: 1 }, stale: true });

    await vi.advanceTimersByTimeAsync(1000); // back, with no reload
    expect(feed.getSnapshot()).toEqual({ data: { n: 2 }, stale: false });
    stop();
  });

  it("stays empty, not stale, when there was never any data", async () => {
    const feed = createPolledFeed({
      load: () => Promise.resolve(null),
      intervalMs: 1000,
    });
    await feed.refresh();
    expect(feed.getSnapshot()).toEqual({ data: null, stale: false });
  });

  it("stops polling when stopped", async () => {
    const load = vi.fn().mockResolvedValue(1);
    const stop = createPolledFeed({ load, intervalMs: 1000 }).start();
    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("drops a load that a newer value overtook", async () => {
    let finish: (value: string) => void = () => {};
    const feed = createPolledFeed<string>({
      load: () => new Promise((resolve) => (finish = resolve)),
      intervalMs: 1000,
    });
    const pending = feed.refresh();
    feed.accept("pushed");
    finish("older poll");
    await pending;
    expect(feed.getSnapshot().data).toBe("pushed");
  });

  it("notifies subscribers only when the snapshot changes", async () => {
    const feed = createPolledFeed<string>({
      load: () => Promise.reject(new Error("down")),
      intervalMs: 1000,
    });
    const listener = vi.fn();
    feed.subscribe(listener);
    await feed.refresh();
    expect(listener).not.toHaveBeenCalled();
    feed.accept("live");
    await feed.refresh();
    await feed.refresh();
    expect(listener).toHaveBeenCalledTimes(2); // live, then stale once
  });
});
