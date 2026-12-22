import { describe, expect, it } from "vitest";
import { aqiCategory, parseAirQuality } from "./air-quality";

describe("aqiCategory", () => {
  it("maps US AQI bands", () => {
    expect(aqiCategory(31)).toBe("Good");
    expect(aqiCategory(75)).toBe("Moderate");
    expect(aqiCategory(125)).toBe("Unhealthy for sensitive groups");
    expect(aqiCategory(175)).toBe("Unhealthy");
    expect(aqiCategory(250)).toBe("Very unhealthy");
    expect(aqiCategory(400)).toBe("Hazardous");
    expect(aqiCategory(null)).toBe("Unavailable");
  });
});

describe("parseAirQuality", () => {
  const payload = {
    hourly: {
      time: ["2026-12-22T00:00", "2026-12-22T01:00", "2026-12-22T02:00"],
      us_aqi: [31, 30, 31],
      pm2_5: [5.5, 5.7, 5.8],
      pm10: [6.5, 6.8, 6.8],
    },
  };
  it("picks the latest hour at or before now", () => {
    const data = parseAirQuality(payload, new Date("2026-12-22T01:30:00"));
    expect(data?.usAqi).toBe(30);
    expect(data?.pm25).toBe(5.7);
    expect(data?.category).toBe("Good");
    expect(data?.observedAt).toBe("2026-12-22T01:00");
  });
  it("returns null for empty or malformed payloads", () => {
    expect(parseAirQuality(null)).toBeNull();
    expect(parseAirQuality({})).toBeNull();
    expect(parseAirQuality({ hourly: { time: [], us_aqi: [] } })).toBeNull();
  });
});
