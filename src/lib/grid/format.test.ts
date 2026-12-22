import { describe, expect, it } from "vitest";

import {
  arrivalAge,
  formatClock,
  formatDayOfMonth,
  formatDayShort,
  formatEventWhen,
  formatTimePM,
  motionPill,
  relativeAge,
} from "./format";

// America/Edmonton sits at UTC-06:00 year-round in the current
// tzdata (permanent daylight time), so 11:35 PM on Dec 21 local
// is 2026-12-22 05:35 UTC.
const NIGHT = new Date("2026-12-22T05:35:00.000Z");

describe("formatClock", () => {
  it("renders the header casing: 12h PM time, uppercase date", () => {
    expect(formatClock(NIGHT)).toEqual({
      time: "11:35 PM",
      date: "MON, DEC 21",
    });
  });
});

describe("arrivalAge", () => {
  const before = (ms: number) => new Date(NIGHT.getTime() - ms).toISOString();

  it("reads as just now under a minute, or ahead of a lagging clock", () => {
    expect(arrivalAge(before(59_000), NIGHT)).toBe("just now");
    expect(arrivalAge(before(-10_000), NIGHT)).toBe("just now");
  });

  it("counts up from there, and rejects an unparseable time", () => {
    expect(arrivalAge(before(2 * 60_000), NIGHT)).toBe("2m ago");
    expect(arrivalAge(before(3 * 60 * 60_000), NIGHT)).toBe("3h ago");
    expect(arrivalAge("not-a-date", NIGHT)).toBeNull();
  });
});

describe("formatDayOfMonth", () => {
  it("renders the Edmonton day of the month for a forecast step", () => {
    expect(formatDayOfMonth("2026-12-22T05:35:00.000Z")).toBe("21");
    expect(formatDayOfMonth("2026-12-22T20:00:00.000Z")).toBe("22");
    expect(formatDayOfMonth("2026-12-24T00:00:00-06:00")).toBe("24");
  });

  it("returns empty for an unparseable datetime", () => {
    expect(formatDayOfMonth("not-a-date")).toBe("");
  });
});

describe("formatTimePM", () => {
  it("formats the sunset in the same PM casing as the clock", () => {
    // sun.sun's real next_setting: 2026-12-22 23:36:44 UTC is
    // 5:36 PM in Edmonton.
    expect(formatTimePM("2026-12-22T23:36:44.192574+00:00")).toBe("5:36 PM");
  });

  it("returns null for missing or unparseable values", () => {
    expect(formatTimePM(null)).toBeNull();
    expect(formatTimePM("not a date")).toBeNull();
  });
});

describe("formatDayShort", () => {
  it("labels a forecast step with its Edmonton weekday", () => {
    expect(formatDayShort("2026-12-23T00:22:00+00:00")).toBe("Tue");
  });
});

describe("relativeAge", () => {
  it("renders minutes, hours and days compactly", () => {
    expect(relativeAge("2026-12-22T05:33:00.000Z", NIGHT)).toBe("2m");
    expect(relativeAge("2026-12-22T02:35:00.000Z", NIGHT)).toBe("3h");
    expect(relativeAge("2026-12-19T05:35:00.000Z", NIGHT)).toBe("3d");
  });

  it("returns null for missing or future timestamps", () => {
    expect(relativeAge(null, NIGHT)).toBeNull();
    expect(relativeAge("2026-12-22T06:35:00.000Z", NIGHT)).toBeNull();
  });
});

describe("motionPill", () => {
  it("marks an active sensor with the frog Active pill", () => {
    expect(
      motionPill(
        { label: "Hallway", active: true, lastChanged: "2026-12-22T05:34:00.000Z" },
        NIGHT,
      ),
    ).toEqual({ text: "Hallway Active", tone: "frog" });
  });

  it("shows the age on sky for a sensor changed within the hour", () => {
    expect(
      motionPill(
        { label: "Porch", active: false, lastChanged: "2026-12-22T05:33:00.000Z" },
        NIGHT,
      ),
    ).toEqual({ text: "Porch 2m", tone: "sky" });
  });

  it("rests older sensors as Quiet", () => {
    expect(
      motionPill(
        { label: "Garage", active: false, lastChanged: "2026-12-22T00:39:00.000Z" },
        NIGHT,
      ),
    ).toEqual({ text: "Garage Quiet", tone: "muted" });
  });
});

describe("formatEventWhen", () => {
  it("renders the event pill casing: uppercase day, PM time", () => {
    // 19:00 UTC is 1:00 PM in Edmonton on Dec 22.
    expect(formatEventWhen("2026-12-22T19:00:00.000Z")).toBe(
      "TUE, DEC 22 · 1:00 PM",
    );
  });

  it("returns null for missing or unparseable values", () => {
    expect(formatEventWhen(null)).toBeNull();
    expect(formatEventWhen("not a date")).toBeNull();
  });
});
