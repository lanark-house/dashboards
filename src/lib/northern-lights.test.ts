import { describe, expect, it } from "vitest";
import {
  auroraNoticeFrom,
  auroraWatch,
  formatKp,
  gScaleForKp,
  parseKp,
  parseKpForecast,
} from "./northern-lights";

describe("parseKp", () => {
  it("takes the last object entry with a numeric Kp", () => {
    const payload = [
      { time_tag: "2026-12-22T00:00:00", Kp: 0.33, a_running: 2, station_count: 8 },
      { time_tag: "2026-12-22T03:00:00", Kp: 1.0, a_running: 4, station_count: 8 },
    ];
    expect(parseKp(payload)).toEqual({ kp: 1.0, observedAt: "2026-12-22T03:00:00" });
  });

  it("skips the legacy header row and reads array rows", () => {
    const payload = [
      ["time_tag", "Kp", "a_running", "station_count"],
      ["2026-12-22T00:00:00", "2.33", "9", "8"],
    ];
    expect(parseKp(payload)).toEqual({ kp: 2.33, observedAt: "2026-12-22T00:00:00" });
  });

  it("returns null for malformed payloads", () => {
    expect(parseKp(null)).toBeNull();
    expect(parseKp({})).toBeNull();
    expect(parseKp([])).toBeNull();
    expect(parseKp([{ time_tag: "x" }])).toBeNull();
  });
});

describe("gScaleForKp and formatKp", () => {
  it("maps Kp to the NOAA G scale only from Kp 5", () => {
    expect(gScaleForKp(4.67)).toBeNull();
    expect(gScaleForKp(5)).toBe("G1");
    expect(gScaleForKp(6.33)).toBe("G2");
    expect(gScaleForKp(9)).toBe("G5");
    expect(gScaleForKp(null)).toBeNull();
  });

  it("prints Kp the way the forecast does", () => {
    expect(formatKp(5)).toBe("5");
    expect(formatKp(4.33)).toBe("4.3");
    expect(formatKp(0.33)).toBe("0.3");
  });
});

// The real SWPC 3-day forecast issued 2026-12-22 12:30 UTC,
// trimmed to the Kp breakdown section.
const FORECAST = `:Product: 3-Day Forecast
:Issued: 2026 Dec 22 1230 UTC

A. NOAA Geomagnetic Activity Observation and Forecast

NOAA Kp index breakdown Dec 22-Dec 24 2026

             Dec 22       Dec 23       Dec 24
00-03UT       0.33         2.67         3.67
03-06UT       1.00         3.67         5.00 (G1)
06-09UT       2.33         2.67         4.33
09-12UT       2.33         1.67         2.33
12-15UT       2.33         2.00         2.00
15-18UT       2.33         2.00         2.67
18-21UT       2.00         2.33         2.67
21-00UT       2.33         3.33         3.33

Rationale: Isolated G1 (Minor) geomagnetic storms are expected on 24 Dec.
`;

describe("parseKpForecast", () => {
  it("reads every block with its UTC start and Kp", () => {
    const blocks = parseKpForecast(FORECAST);
    expect(blocks).toHaveLength(24);
    expect(blocks[0]).toEqual({
      startUtc: new Date("2026-12-22T00:00:00.000Z"),
      kp: 0.33,
    });
    const g1 = blocks.find(
      (b) => b.startUtc.toISOString() === "2026-12-24T03:00:00.000Z",
    );
    expect(g1?.kp).toBe(5);
  });

  it("returns an empty list when the table is absent", () => {
    expect(parseKpForecast("no forecast here")).toEqual([]);
    expect(parseKpForecast("")).toEqual([]);
  });
});

describe("auroraWatch", () => {
  const blocks = parseKpForecast(FORECAST);

  it("picks tomorrow night when tonight stays below Kp 4", () => {
    // 2026-12-22 20:00 UTC is early afternoon in Edmonton. Tonight's
    // strongest block is 3.67; the night of Dec 23 reaches 5.00 (G1)
    // in the 03-06UT block, Edmonton evening of the 23rd.
    expect(auroraWatch(blocks, new Date("2026-12-22T20:00:00.000Z"))).toEqual({
      kp: 5,
      when: "tomorrow night",
    });
  });

  it("picks tonight once the strong night is the coming one", () => {
    // 2026-12-24 01:00 UTC is the evening of Dec 23 in Edmonton.
    expect(auroraWatch(blocks, new Date("2026-12-24T01:00:00.000Z"))).toEqual({
      kp: 5,
      when: "tonight",
    });
  });

  it("stays quiet when no night reaches Kp 4", () => {
    expect(auroraWatch(blocks, new Date("2026-12-25T20:00:00.000Z"))).toBeNull();
    expect(auroraWatch([], new Date("2026-12-22T20:00:00.000Z"))).toBeNull();
  });
});

describe("auroraNoticeFrom", () => {
  const blocks = parseKpForecast(FORECAST);
  const now = new Date("2026-12-22T20:00:00.000Z");

  it("prefers an active sky over the forecast", () => {
    expect(auroraNoticeFrom(5.67, blocks, now)).toEqual({
      kind: "active",
      kp: 5.67,
      gScale: "G1",
      label: "Aurora active now · Kp 5.7 (G1)",
    });
  });

  it("forms the watch label with the G scale", () => {
    expect(auroraNoticeFrom(0.33, blocks, now)).toEqual({
      kind: "watch",
      kp: 5,
      gScale: "G1",
      label: "Aurora watch tomorrow night · Kp 5 (G1)",
    });
  });

  it("omits the G scale below Kp 5 and stays null on quiet skies", () => {
    expect(auroraNoticeFrom(4.33, [], now)?.label).toBe(
      "Aurora active now · Kp 4.3",
    );
    expect(auroraNoticeFrom(1, [], now)).toBeNull();
    expect(auroraNoticeFrom(null, [], now)).toBeNull();
  });
});
