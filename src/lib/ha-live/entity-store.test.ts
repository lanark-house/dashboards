import { describe, expect, it } from "vitest";

import { EntityStore } from "./entity-store";

const added = {
  a: { "light.a": { s: "off", a: { name: "A", level: 1 }, lc: 1_766_000_000 } },
};

describe("EntityStore", () => {
  it("expands added entities to the REST shape", () => {
    const store = new EntityStore();
    expect(store.apply(added)).toEqual(["light.a"]);
    expect(store.list()).toEqual([
      {
        entity_id: "light.a",
        state: "off",
        attributes: { name: "A", level: 1 },
        last_changed: new Date(1_766_000_000_000).toISOString(),
        last_updated: new Date(1_766_000_000_000).toISOString(),
      },
    ]);
  });

  it("patches changes over what it holds", () => {
    const store = new EntityStore();
    store.apply(added);
    store.apply({
      c: { "light.a": { "+": { s: "on", a: { hue: 9 } }, "-": { a: ["level"] } } },
    });
    expect(store.list()[0]).toMatchObject({
      state: "on",
      attributes: { name: "A", hue: 9 },
      last_changed: new Date(1_766_000_000_000).toISOString(),
    });
    expect(store.list()[0].attributes).not.toHaveProperty("level");
  });

  it("moves only last_updated when only attributes change", () => {
    const store = new EntityStore();
    store.apply(added);
    store.apply({
      c: { "light.a": { "+": { a: { level: 2 }, lu: 1_766_000_060 } } },
    });
    expect(store.list()[0]).toMatchObject({
      last_changed: new Date(1_766_000_000_000).toISOString(),
      last_updated: new Date(1_766_000_060_000).toISOString(),
    });
    store.apply({ c: { "light.a": { "+": { s: "on", lc: 1_766_000_120 } } } });
    expect(store.list()[0]).toMatchObject({
      last_changed: new Date(1_766_000_120_000).toISOString(),
      last_updated: new Date(1_766_000_120_000).toISOString(),
    });
  });

  it("removes entities and ignores changes to unknown ones", () => {
    const store = new EntityStore();
    store.apply(added);
    expect(store.apply({ c: { "light.x": { "+": { s: "on" } } } })).toEqual([]);
    expect(store.apply({ r: ["light.a", "light.x"] })).toEqual(["light.a"]);
    expect(store.list()).toEqual([]);
  });
});
