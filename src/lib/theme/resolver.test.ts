import { describe, expect, it } from "vitest";

import {
  isSeason,
  isWeatherTheme,
  resolveTheme,
  seasonForDate,
  weatherThemeForCondition,
} from "./resolver";

describe("seasonForDate", () => {
  it.each([
    [new Date(2026, 0, 15), "winter"],
    [new Date(2026, 1, 28), "winter"],
    [new Date(2026, 2, 1), "spring"],
    [new Date(2026, 4, 31), "spring"],
    [new Date(2026, 5, 1), "summer"],
    [new Date(2026, 7, 31), "summer"],
    [new Date(2026, 8, 1), "autumn"],
    [new Date(2026, 10, 30), "autumn"],
    [new Date(2026, 11, 1), "winter"],
  ])("maps %s to %s", (date, season) => {
    expect(seasonForDate(date)).toBe(season);
  });
});

describe("weatherThemeForCondition", () => {
  it.each([
    ["sunny", "clear"],
    ["clear-night", "night"],
    ["partlycloudy", "partly-cloudy"],
    ["cloudy", "overcast"],
    ["fog", "overcast"],
    ["rainy", "rain"],
    ["pouring", "rain"],
    ["snowy", "snow"],
    ["snowy-rainy", "snow"],
    ["hail", "storm"],
    ["lightning", "storm"],
    ["lightning-rainy", "storm"],
    ["windy", "clear"],
    ["windy-variant", "partly-cloudy"],
    ["exceptional", "storm"],
  ])("maps the Home Assistant condition %s to %s", (condition, theme) => {
    expect(weatherThemeForCondition(condition, false)).toBe(theme);
  });

  it.each([
    ["Sunny", "clear"],
    ["Clear Night", "night"],
    ["Partly Cloudy", "partly-cloudy"],
    ["Pouring Rain", "rain"],
    ["Wintry Mix", "snow"],
    ["Thunderstorms", "storm"],
  ])("maps the display label %s to %s", (label, theme) => {
    expect(weatherThemeForCondition(label, false)).toBe(theme);
  });

  it("turns a clear day theme into night after dark", () => {
    expect(weatherThemeForCondition("sunny", true)).toBe("night");
    expect(weatherThemeForCondition("windy", true)).toBe("night");
  });

  it("keeps the mapped theme for non-clear conditions at night", () => {
    expect(weatherThemeForCondition("rainy", true)).toBe("rain");
    expect(weatherThemeForCondition("snowy", true)).toBe("snow");
  });

  it("falls back by day/night for unknown or missing conditions", () => {
    expect(weatherThemeForCondition("unknown", false)).toBe("clear");
    expect(weatherThemeForCondition(null, false)).toBe("clear");
    expect(weatherThemeForCondition(undefined, false)).toBe("clear");
    expect(weatherThemeForCondition("unknown", true)).toBe("night");
    expect(weatherThemeForCondition(null, true)).toBe("night");
  });
});

describe("resolveTheme", () => {
  it("resolves a winter snow theme", () => {
    expect(
      resolveTheme({
        date: new Date(2026, 11, 21),
        weatherCondition: "snowy",
        isNight: false,
      }),
    ).toEqual({ season: "winter", weatherTheme: "snow", isDark: false });
  });

  it("resolves a summer clear theme", () => {
    expect(
      resolveTheme({
        date: new Date(2026, 6, 15),
        weatherCondition: "sunny",
        isNight: false,
      }),
    ).toEqual({ season: "summer", weatherTheme: "clear", isDark: false });
  });

  it("marks storm and night themes dark", () => {
    const date = new Date(2026, 3, 10);
    expect(
      resolveTheme({ date, weatherCondition: "lightning-rainy" }).isDark,
    ).toBe(true);
    expect(
      resolveTheme({ date, weatherCondition: "clear-night" }).isDark,
    ).toBe(true);
    expect(resolveTheme({ date, weatherCondition: "rainy" }).isDark).toBe(
      false,
    );
  });

  it("marks any theme dark when it is night", () => {
    expect(
      resolveTheme({
        date: new Date(2026, 9, 3),
        weatherCondition: "rainy",
        isNight: true,
      }).isDark,
    ).toBe(true);
  });

  it("defaults isNight to false", () => {
    expect(
      resolveTheme({ date: new Date(2026, 6, 15), weatherCondition: "sunny" }),
    ).toEqual({ season: "summer", weatherTheme: "clear", isDark: false });
  });
});

describe("override guards", () => {
  it("accepts only known seasons and weather themes", () => {
    expect(isSeason("winter")).toBe(true);
    expect(isSeason("monsoon")).toBe(false);
    expect(isSeason(null)).toBe(false);
    expect(isWeatherTheme("snow")).toBe(true);
    expect(isWeatherTheme("partly cloudy")).toBe(false);
    expect(isWeatherTheme(undefined)).toBe(false);
  });
});
