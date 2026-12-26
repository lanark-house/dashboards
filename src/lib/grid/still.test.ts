import { describe, expect, it } from "vitest";

import { EMPTY_STILL, stampSrc, stillFrames, stillReducer } from "./still";

describe("camera still recovery", () => {
  const good = stillReducer(EMPTY_STILL, { type: "loaded", src: "a", at: 1 });

  it("keeps the shown frame up while the next one loads", () => {
    expect(stillFrames(good, "b")).toEqual(["a", "b"]);
  });

  it("keeps the last good frame when a refresh fails, then recovers", () => {
    const failed = stillReducer(good, { type: "failed", src: "b" });
    expect(stillFrames(failed, "b")).toEqual(["a"]);
    expect(failed.shown).toEqual({ src: "a", at: 1 });

    // The retry is a new source, so it mounts and can replace the frame.
    expect(stillFrames(failed, "c")).toEqual(["a", "c"]);
    const back = stillReducer(failed, { type: "loaded", src: "c", at: 2 });
    expect(stillFrames(back, "c")).toEqual(["c"]);
    expect(back.failedSrc).toBeNull();
  });

  it("has no frame when nothing ever loaded, but still retries", () => {
    const failed = stillReducer(EMPTY_STILL, { type: "failed", src: "a" });
    expect(stillFrames(failed, "a")).toEqual([]);
    expect(stillFrames(failed, "b")).toEqual(["b"]);
  });

  it("stamps sources with and without a query", () => {
    expect(stampSrc("/x", 5)).toBe("/x?t=5");
    expect(stampSrc("/x?event=1", 5)).toBe("/x?event=1&t=5");
  });
});
