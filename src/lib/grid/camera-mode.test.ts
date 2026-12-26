import { describe, expect, it } from "vitest";

import { frigateTileMode, frigateTileView } from "./camera-mode";
import {
  FRIGATE_EVENT_MAX_AGE_MS,
  FRIGATE_LIVE_MS,
  FRIGATE_SNAPSHOT_MS,
} from "./config";

const NOW = new Date("2026-12-23T18:00:00.000Z").getTime();
const iso = (ms: number) => new Date(ms).toISOString();

describe("frigateTileMode", () => {
  it("shows the live still when there is no person event", () => {
    expect(frigateTileMode(null, NOW)).toBe("live");
  });

  it("shows the event while the event is fresh", () => {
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

describe("frigateTileView", () => {
  const fresh = { eventId: "17.5-abc", startTime: iso(NOW - 30_000) };
  const aged = { ...fresh, startTime: iso(NOW - FRIGATE_EVENT_MAX_AGE_MS - 1) };

  it("refreshes the live still at 1 Hz without a fresh event", () => {
    for (const event of [null, aged]) {
      expect(frigateTileView("camera.x", event, NOW)).toEqual({
        mode: "live",
        stillUrl: "/api/cameras/frigate/camera.x",
        stillMs: FRIGATE_LIVE_MS,
        clipUrl: null,
      });
    }
    expect(FRIGATE_LIVE_MS).toBe(1_000);
  });

  it("plays the event's clip over its snapshot while fresh", () => {
    expect(frigateTileView("camera.x", fresh, NOW)).toEqual({
      mode: "event",
      stillUrl: "/api/cameras/frigate/camera.x/event/snapshot?event=17.5-abc",
      stillMs: FRIGATE_SNAPSHOT_MS,
      clipUrl: "/api/cameras/frigate/camera.x/event/clip?event=17.5-abc",
    });
  });
});
