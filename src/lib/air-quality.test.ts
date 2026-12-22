import { describe, expect, it } from "vitest";
import { aqhiRisk, aqiCategory, parseAirQuality, parseAqhi } from "./air-quality";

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

describe("aqhiRisk", () => {
  it("maps AQHI health-risk bands", () => {
    expect(aqhiRisk(1)).toBe("Low risk");
    expect(aqhiRisk(3)).toBe("Low risk");
    expect(aqhiRisk(4)).toBe("Moderate risk");
    expect(aqhiRisk(6)).toBe("Moderate risk");
    expect(aqhiRisk(7)).toBe("High risk");
    expect(aqhiRisk(9)).toBe("High risk");
    expect(aqhiRisk(10)).toBe("Very high risk");
    expect(aqhiRisk(10.4)).toBe("Very high risk");
    expect(aqhiRisk(null)).toBe("Unavailable");
    expect(aqhiRisk(0)).toBe("Unavailable");
  });
});

describe("parseAqhi", () => {
  it("parses the Airdrie AQHI sensor state", () => {
    const data = parseAqhi({
      state: "2.2",
      attributes: { location: "Airdrie", device_class: "aqi" },
      last_changed: "2026-12-22T17:35:29.952662+00:00",
    });
    expect(data?.value).toBe(2.2);
    expect(data?.risk).toBe("Low risk");
    expect(data?.location).toBe("Airdrie");
    expect(data?.observedAt).toBe("2026-12-22T17:35:29.952662+00:00");
  });
  it("falls back to Airdrie when no location attribute is present", () => {
    const data = parseAqhi({ state: "5", attributes: {} });
    expect(data?.location).toBe("Airdrie");
    expect(data?.risk).toBe("Moderate risk");
    expect(data?.observedAt).toBeNull();
  });
  it("returns null for missing or unusable entities", () => {
    expect(parseAqhi(undefined)).toBeNull();
    expect(parseAqhi(null)).toBeNull();
    expect(parseAqhi({ state: "unavailable" })).toBeNull();
    expect(parseAqhi({ state: "unknown" })).toBeNull();
    expect(parseAqhi({ state: "0" })).toBeNull();
  });
});
