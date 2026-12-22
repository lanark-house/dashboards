import { describe, expect, it } from "vitest";

import {
  FinanceStore,
  parseFinancePayload,
  type FinancePayload,
} from "./store";

const VALID: FinancePayload = {
  portfolioValue: 142850,
  dayChange: -320,
  dayChangePercent: -0.22,
  marketStatus: "OPEN",
  sparkline: [141200, 141500, 142850],
};

describe("parseFinancePayload", () => {
  it("accepts a complete payload", () => {
    expect(parseFinancePayload(VALID)).toEqual(VALID);
  });

  it("rejects non-objects and missing fields", () => {
    expect(parseFinancePayload(null)).toBeNull();
    expect(parseFinancePayload("finance")).toBeNull();
    expect(parseFinancePayload({ portfolioValue: 1 })).toBeNull();
  });

  it("rejects non-finite numbers and bad sparkline entries", () => {
    expect(
      parseFinancePayload({ ...VALID, dayChange: Number.NaN }),
    ).toBeNull();
    expect(
      parseFinancePayload({ ...VALID, sparkline: [1, "2", 3] }),
    ).toBeNull();
  });

  it("rejects an unknown market status", () => {
    expect(
      parseFinancePayload({ ...VALID, marketStatus: "CLOSED" }),
    ).toBeNull();
  });
});

describe("FinanceStore", () => {
  it("starts empty, then holds and clears a pushed payload", async () => {
    const store = new FinanceStore(null);
    await expect(store.get()).resolves.toBeNull();
    await store.set(VALID);
    await expect(store.get()).resolves.toEqual(VALID);
    await store.clear();
    await expect(store.get()).resolves.toBeNull();
  });
});
