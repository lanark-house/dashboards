import { afterEach, describe, expect, it, vi } from "vitest";

import { isGridEntity } from "../home-assistant";
import { EntityStore } from "../ha-live/entity-store";
import { createBroadcast } from "./broadcast";
import { isDay, readSun } from "./day-mode";

const modeFor = (entity: { state: string } | undefined) =>
  isDay({ sun: readSun(entity) }) ? "day" : "night";

describe("sun state to grid mode", () => {
  it("is day while the sun is above the horizon", () => {
    expect(modeFor({ state: "above_horizon" })).toBe("day");
  });

  it("is night while the sun is below the horizon", () => {
    expect(modeFor({ state: "below_horizon" })).toBe("night");
  });

  it("is night when the sun entity is missing", () => {
    expect(modeFor(undefined)).toBe("night");
  });

  it.each(["unavailable", "unknown", ""])(
    "is night when the sun entity reports %j",
    (state) => {
      expect(modeFor({ state })).toBe("night");
    },
  );

  it("is night before any data, or when the data carries no sun", () => {
    expect(isDay(null)).toBe(false);
    expect(isDay({})).toBe(false);
  });
});

describe("a sun.sun change on the live stream", () => {
  afterEach(() => vi.useRealTimers());

  it("pushes a payload when the sun rises, and none while it only moves", async () => {
    vi.useFakeTimers();
    const store = new EntityStore();
    store.apply({
      a: { "sun.sun": { s: "below_horizon", a: { elevation: -1 } } },
    });
    const broadcast = createBroadcast({
      build: async () => ({
        sun: readSun(store.list().find((e) => e.entity_id === "sun.sun")),
        fetchedAt: new Date().toISOString(),
      }),
      coalesceMs: 250,
    });
    const change = async (diff: { s?: string; a?: Record<string, unknown> }) => {
      const touched = store.apply({ c: { "sun.sun": { "+": diff } } });
      expect(touched.some(isGridEntity)).toBe(true);
      broadcast.notify();
      await vi.advanceTimersByTimeAsync(300);
    };

    const pushed: boolean[] = [];
    broadcast.subscribe((data) => pushed.push(isDay(data)));
    await vi.advanceTimersByTimeAsync(300);
    await change({ a: { elevation: -0.9 } });
    expect(pushed).toEqual([false]);
    await change({ s: "above_horizon" });
    expect(pushed).toEqual([false, true]);
  });
});
