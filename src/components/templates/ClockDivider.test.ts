import { describe, expect, it } from "vitest";

import { clockParts } from "./ClockDivider";

describe("clockParts", () => {
  it("marks the late evening as PM", () => {
    // 22:14 local — the reference moment from the night audit.
    expect(clockParts(new Date(2026, 11, 21, 22, 14))).toEqual({
      time: "10:14",
      meridiem: "PM",
    });
  });

  it("marks the small hours as AM", () => {
    expect(clockParts(new Date(2026, 11, 22, 4, 14))).toEqual({
      time: "4:14",
      meridiem: "AM",
    });
  });

  it("renders midnight and noon as 12 with the right meridiem", () => {
    expect(clockParts(new Date(2026, 0, 1, 0, 5))).toEqual({
      time: "12:05",
      meridiem: "AM",
    });
    expect(clockParts(new Date(2026, 0, 1, 12, 5))).toEqual({
      time: "12:05",
      meridiem: "PM",
    });
  });
});
