import { afterEach, describe, expect, it, vi } from "vitest";

import type { HaState } from "./ha-live";
import { getGridData, isGridEntity } from "./home-assistant";

const live = vi.hoisted(() => ({ states: [] as unknown[] }));

vi.mock("./ha-live", () => ({
  getLiveStates: () => live.states,
  onLiveChange: () => () => {},
}));
vi.mock("./northern-lights", () => ({ getAuroraNotice: async () => null }));

const museMessage = async (state?: string) => {
  live.states =
    state === undefined
      ? []
      : [{ entity_id: "input_text.muse_ai", state, attributes: {} } as HaState];
  return (await getGridData())?.museMessage;
};

afterEach(() => {
  live.states = [];
});

describe("getGridData museMessage", () => {
  it("carries the slot's text, trimmed", async () => {
    expect(await museMessage("  Dinner at six, 2 guests ")).toBe(
      "Dinner at six, 2 guests",
    );
  });

  it.each(["", "   ", "unavailable", "unknown"])(
    "is null when the state is %j",
    async (state) => {
      expect(await museMessage(state)).toBeNull();
    },
  );

  it("is null when the entity is missing", async () => {
    expect(await museMessage()).toBeNull();
  });

  it("changes to the slot reach the grid stream", () => {
    expect(isGridEntity("input_text.muse_ai")).toBe(true);
  });
});
