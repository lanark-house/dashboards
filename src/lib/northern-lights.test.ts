import { describe, expect, it } from "vitest";
import {
  airdrieOutlook,
  gScaleForKp,
  parseBz,
  parseKp,
  parseWindSpeed,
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

describe("summary parsers", () => {
  it("reads proton speed and Bz from the summary products", () => {
    expect(parseWindSpeed([{ proton_speed: 314, time_tag: "2026-12-22T06:36:00Z" }])).toBe(314);
    expect(parseBz([{ bt: 4, bz_gsm: -3, time_tag: "2026-12-22T06:36:00Z" }])).toBe(-3);
    expect(parseWindSpeed(null)).toBeNull();
    expect(parseBz([{}])).toBeNull();
  });
});

describe("airdrieOutlook and gScaleForKp", () => {
  it("maps Kp bands to the Airdrie outlook", () => {
    expect(airdrieOutlook(1)).toBe("Unlikely from Airdrie");
    expect(airdrieOutlook(3.33)).toBe("Possible low in the north");
    expect(airdrieOutlook(4.67)).toBe("Likely if skies are clear");
    expect(airdrieOutlook(5)).toBe("Storm — likely overhead");
    expect(airdrieOutlook(null)).toBe("Unavailable");
  });

  it("maps Kp to the NOAA G scale only from Kp 5", () => {
    expect(gScaleForKp(4.67)).toBeNull();
    expect(gScaleForKp(5)).toBe("G1");
    expect(gScaleForKp(6.33)).toBe("G2");
    expect(gScaleForKp(9)).toBe("G5");
  });
});
