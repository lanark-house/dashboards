import { describe, expect, it } from "vitest";

import { STILL_HELD_MS, STILL_RETRY_MS, STILL_TIMEOUT_MS } from "./config";
import {
  EMPTY_STILL,
  isHeld,
  nextStillDelay,
  stampSrc,
  stillFrames,
  stillPhase,
  stillReducer,
} from "./still";

describe("camera still recovery", () => {
  const good = stillReducer(EMPTY_STILL, { type: "loaded", src: "a", at: 1 });

  it("keeps the shown frame up while the next one loads", () => {
    expect(stillFrames(good, "b")).toEqual(["a", "b"]);
  });

  it("keeps the last good frame when a refresh fails, then recovers", () => {
    const failed = stillReducer(good, { type: "failed", src: "b", at: 2 });
    expect(stillFrames(failed, "b")).toEqual(["a"]);
    expect(failed.shown).toEqual({ src: "a", at: 1 });

    // The retry is a new source, so it mounts and can replace the frame.
    expect(stillFrames(failed, "c")).toEqual(["a", "c"]);
    const back = stillReducer(failed, { type: "loaded", src: "c", at: 2 });
    expect(stillFrames(back, "c")).toEqual(["c"]);
    expect(back.failedSrc).toBeNull();
  });

  it("has no frame when nothing ever loaded, but still retries", () => {
    const failed = stillReducer(EMPTY_STILL, { type: "failed", src: "a", at: 1 });
    expect(stillFrames(failed, "a")).toEqual([]);
    expect(stillFrames(failed, "b")).toEqual(["b"]);
  });

  it("stamps sources with and without a query", () => {
    expect(stampSrc("/x", 5)).toBe("/x?t=5");
    expect(stampSrc("/x?event=1", 5)).toBe("/x?event=1&t=5");
  });
});

describe("isHeld", () => {
  const good = stillReducer(EMPTY_STILL, { type: "loaded", src: "a", at: 0 });
  const fail = (at: number) =>
    stillReducer(good, { type: "failed", src: "b", at });

  it("ignores a brief miss and labels a frame that has gone old", () => {
    expect(isHeld(good)).toBe(false);
    expect(isHeld(fail(1_000))).toBe(false);
    expect(isHeld(fail(STILL_HELD_MS))).toBe(true);
  });

  it("clears on the next frame, and needs a frame to hold", () => {
    const back = stillReducer(fail(STILL_HELD_MS), {
      type: "loaded",
      src: "c",
      at: STILL_HELD_MS + 1,
    });
    expect(isHeld(back)).toBe(false);
    expect(
      isHeld(stillReducer(EMPTY_STILL, { type: "failed", src: "a", at: 9e9 })),
    ).toBe(false);
  });
});

describe("still cadence", () => {
  it("reads the phase of the current attempt only", () => {
    const good = stillReducer(EMPTY_STILL, { type: "loaded", src: "a", at: 1 });
    expect(stillPhase(EMPTY_STILL, null)).toBe("loading");
    expect(stillPhase(good, "a")).toBe("loaded");
    expect(stillPhase(good, "b")).toBe("loading");
    const failed = stillReducer(good, { type: "failed", src: "b", at: 2 });
    expect(stillPhase(failed, "b")).toBe("failed");
    expect(stillPhase(failed, "c")).toBe("loading");
  });

  it("starts at once, then ticks from the start of each attempt", () => {
    expect(nextStillDelay("loading", null, 1_000, 5_000)).toBe(0);
    expect(nextStillDelay("loaded", 5_000, 1_000, 5_300)).toBe(700);
    expect(nextStillDelay("loaded", 5_000, 1_000, 8_000)).toBe(0);
  });

  it("lets a slow frame finish instead of replacing it", () => {
    expect(nextStillDelay("loading", 0, 1_000, 0)).toBe(STILL_TIMEOUT_MS);
    expect(nextStillDelay("loading", 0, 60_000, 0)).toBe(60_000);
  });

  it("retries on the next tick at 1 Hz, sooner than a slow cadence", () => {
    expect(nextStillDelay("failed", 0, 1_000, 50)).toBe(1_000);
    expect(nextStillDelay("failed", 0, 60_000, 50)).toBe(STILL_RETRY_MS);
  });
});
