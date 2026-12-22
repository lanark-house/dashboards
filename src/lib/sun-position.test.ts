import { describe, expect, it } from "vitest";

import {
  compassDirection,
  formatDegrees,
  formatUntil,
  nextSunEvent,
  parseSunPosition,
} from "./sun-position";

// sun.sun as Home Assistant reported it live on 2026-12-22 at
// 11:20 UTC (04:20 Edmonton): below the horizon before a 15:32 UTC
// sunrise, elevation -38.85, azimuth 79.16, rising.
const LIVE_SUN = {
  entity_id: "sun.sun",
  state: "below_horizon",
  attributes: {
    next_dawn: "2026-12-22T14:50:23.013531+00:00",
    next_dusk: "2026-12-23T00:18:55.644668+00:00",
    next_midnight: "2026-12-23T07:35:08+00:00",
    next_noon: "2026-12-22T19:34:14+00:00",
    next_rising: "2026-12-22T15:32:34.424316+00:00",
    next_setting: "2026-12-22T23:36:44.192574+00:00",
    elevation: -38.85,
    azimuth: 79.16,
    rising: true,
    friendly_name: "Sun",
  },
};

describe("parseSunPosition", () => {
  it("parses the live sun.sun entity", () => {
    const data = parseSunPosition([
      { entity_id: "person.colton", state: "home", attributes: {} },
      LIVE_SUN,
    ]);
    expect(data).not.toBeNull();
    expect(data?.aboveHorizon).toBe(false);
    expect(data?.rising).toBe(true);
    expect(data?.elevationDeg).toBe(-38.8);
    expect(data?.azimuthDeg).toBe(79.2);
    expect(data?.azimuthCompass).toBe("E");
    expect(data?.nextRising).toBe("2026-12-22T15:32:34.424316+00:00");
    expect(data?.nextSetting).toBe("2026-12-22T23:36:44.192574+00:00");
  });

  it("returns null without a usable sun.sun", () => {
    expect(parseSunPosition(null)).toBeNull();
    expect(parseSunPosition([])).toBeNull();
    expect(
      parseSunPosition([
        { entity_id: "sun.sun", state: "above_horizon", attributes: {} },
      ]),
    ).toBeNull();
  });

  it("drops unparseable event times instead of carrying them", () => {
    const data = parseSunPosition([
      {
        entity_id: "sun.sun",
        state: "above_horizon",
        attributes: { elevation: 12, azimuth: 180, next_dawn: "soon" },
      },
    ]);
    expect(data?.nextDawn).toBeNull();
    expect(data?.azimuthCompass).toBe("S");
  });
});

describe("compassDirection", () => {
  it("maps azimuths to the 16-point compass", () => {
    expect(compassDirection(0)).toBe("N");
    expect(compassDirection(90)).toBe("E");
    expect(compassDirection(191)).toBe("S");
    expect(compassDirection(270)).toBe("W");
    expect(compassDirection(359)).toBe("N");
    expect(compassDirection(-10)).toBe("N");
  });
});

describe("nextSunEvent", () => {
  it("picks the sunrise before the sunset on a winter morning", () => {
    const data = parseSunPosition([LIVE_SUN]);
    const event = nextSunEvent(data!, new Date("2026-12-22T11:20:00Z"));
    expect(event?.label).toBe("Sunrise");
    expect(event?.inMinutes).toBe(252);
  });

  it("returns null when both events have passed", () => {
    const event = nextSunEvent(
      {
        nextRising: "2026-12-22T15:32:34+00:00",
        nextSetting: "2026-12-22T23:36:44+00:00",
      },
      new Date("2026-12-23T01:00:00Z"),
    );
    expect(event).toBeNull();
  });
});

describe("formatUntil and formatDegrees", () => {
  it("renders compact waits and signed elevations", () => {
    expect(formatUntil(38)).toBe("38m");
    expect(formatUntil(252)).toBe("4h 12m");
    expect(formatUntil(1500)).toBe("1d 1h");
    expect(formatDegrees(-38.8)).toBe("-38.8°");
    expect(formatDegrees(79.2)).toBe("79.2°");
  });
});
