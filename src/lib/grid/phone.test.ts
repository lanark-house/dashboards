import { describe, expect, it } from "vitest";

import { phoneReading } from "./phone";

describe("phoneReading", () => {
  it.each([
    ["charging", true],
    ["full", true],
    ["discharging", false],
    ["not_charging", false],
  ])("maps battery state %s to charging: %s", (state, charging) => {
    expect(phoneReading({ state: "44" }, { state })).toEqual({
      level: 44,
      charging,
    });
  });

  it("keeps an empty battery as a real reading", () => {
    expect(phoneReading({ state: "0" }, { state: "discharging" })).toEqual({
      level: 0,
      charging: false,
    });
  });

  it("is null when either entity is missing", () => {
    expect(phoneReading(undefined, undefined)).toBeNull();
    expect(phoneReading(undefined, { state: "charging" })).toBeNull();
    expect(phoneReading({ state: "44" }, undefined)).toBeNull();
  });

  it.each(["unavailable", "unknown"])("is null when a sensor is %s", (state) => {
    expect(phoneReading({ state }, { state: "charging" })).toBeNull();
    expect(phoneReading({ state: "44" }, { state })).toBeNull();
  });
});
