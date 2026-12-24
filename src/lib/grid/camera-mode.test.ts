import { describe, expect, it } from "vitest";

import { frigateTileMode } from "./camera-mode";
import { FRIGATE_EVENT_MAX_AGE_MS } from "./config";

const NOW = new Date("2026-12-23T18:00:00.000Z").getTime();
const iso = (ms: number) => new Date(ms).toISOString();

describe("frigateTileMode", () => {
  it("shows the live still when there is no person event", () => {
    expect(frigateTileMode(null, NOW)).toBe("live");
  });

  it("shows the event snapshot while the event is fresh", () => {
    expect(frigateTileMode(iso(NOW - 30_000), NOW)).toBe("event");
    expect(frigateTileMode(iso(NOW - FRIGATE_EVENT_MAX_AGE_MS), NOW)).toBe(
      "event",
    );
  });

  it("returns to the live still once the event is too old", () => {
    expect(frigateTileMode(iso(NOW - FRIGATE_EVENT_MAX_AGE_MS - 1), NOW)).toBe(
      "live",
    );
    expect(frigateTileMode(iso(NOW - 3_600_000), NOW)).toBe("live");
  });

  it("treats a future or unparseable start time as live", () => {
    expect(frigateTileMode(iso(NOW + 60_000), NOW)).toBe("live");
    expect(frigateTileMode("not-a-date", NOW)).toBe("live");
  });
});
