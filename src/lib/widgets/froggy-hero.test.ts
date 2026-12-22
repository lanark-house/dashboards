import { describe, expect, it } from "vitest";

import { SEASONS, WEATHER_THEMES } from "../theme/resolver";
import {
  captionFor,
  conciseCaption,
  heroImageFor,
  isDegradedWeather,
  postureLabel,
} from "./froggy-hero";

describe("froggy hero helpers", () => {
  it("maps every weather theme to a flat hero asset", () => {
    for (const theme of WEATHER_THEMES) {
      expect(heroImageFor(theme)).toMatch(/^\/froggy\/webp\/hero-.+\.webp$/);
    }
  });

  it("keeps every seasonal caption under eight words", () => {
    for (const theme of WEATHER_THEMES) {
      for (const season of SEASONS) {
        expect(captionFor(theme, season).split(/\s+/).length).toBeLessThan(8);
      }
    }
  });

  it("uses a short summary and falls back for a long one", () => {
    expect(conciseCaption("Soft spring rain falling", "x")).toBe(
      "Soft spring rain falling",
    );
    expect(
      conciseCaption("Wind 12 km/h Humidity 40% Visibility 10 km today", "fallback caption"),
    ).toBe("fallback caption");
    expect(conciseCaption("", "fallback caption")).toBe("fallback caption");
  });

  it("treats missing temperature with an unavailable condition as degraded", () => {
    expect(isDegradedWeather(null, "Unavailable")).toBe(true);
    expect(isDegradedWeather(null, "Loading")).toBe(true);
    expect(isDegradedWeather(null, "Sunny", true)).toBe(true);
    expect(isDegradedWeather(21, "Sunny")).toBe(false);
    expect(isDegradedWeather(null, "Sunny")).toBe(false);
  });

  it("maps presence to a Home or Away posture", () => {
    expect(postureLabel("home")).toBe("Home");
    expect(postureLabel("not_home")).toBe("Away");
    expect(postureLabel(undefined)).toBe("Away");
    expect(postureLabel("unknown")).toBe("Away");
  });
});
