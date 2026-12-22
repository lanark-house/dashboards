import { describe, expect, it } from "vitest";

import { packMasonry, packWithDisplacement } from "./pack";
import {
  FILL_TOLERANCE_UNITS,
  FRAME_HEIGHT_UNITS,
  type MasonryPlacement,
  type ResolvedItem,
} from "./types";

const natural = (
  widgetId: string,
  colSpan: number,
  height: number,
): ResolvedItem => ({
  widgetId,
  colSpan,
  height,
  minHeight: height,
  absorber: false,
});

const absorber = (
  widgetId: string,
  colSpan: number,
  minHeight: number,
): ResolvedItem => ({
  widgetId,
  colSpan,
  height: minHeight,
  minHeight,
  absorber: true,
});

/** No two placements may overlap in column-and-height space. */
function expectNoOverlaps(placements: MasonryPlacement[]): void {
  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      const a = placements[i];
      const b = placements[j];
      const colsOverlap =
        a.col < b.col + b.colSpan && b.col < a.col + a.colSpan;
      const heightsOverlap =
        a.top < b.top + b.height && b.top < a.top + a.height;
      expect(
        colsOverlap && heightsOverlap,
        `${a.key} overlaps ${b.key}`,
      ).toBe(false);
    }
  }
}

describe("packMasonry", () => {
  it("stacks full-width widgets at their natural heights to an exact fill", () => {
    const result = packMasonry([
      natural("a", 6, 5),
      natural("b", 6, 7),
    ]);
    expect(result.overflowWidgetIds).toEqual([]);
    expect(result.complete).toBe(true);
    expect(result.columnHeights).toEqual(
      Array.from({ length: 6 }, () => FRAME_HEIGHT_UNITS),
    );
    expect(result.placements.map((p) => [p.widgetId, p.top, p.height])).toEqual(
      [
        ["a", 0, 5],
        ["b", 5, 7],
      ],
    );
    expectNoOverlaps(result.placements);
  });

  it("packs a narrow widget beside a shorter neighbour, not below it", () => {
    const result = packMasonry([
      natural("clock", 2, 1),
      natural("devops", 4, 1),
      natural("pair", 6, 2),
    ]);
    const devops = result.placements.find((p) => p.widgetId === "devops");
    expect(devops).toMatchObject({ col: 3, top: 0 });
    const pair = result.placements.find((p) => p.widgetId === "pair");
    expect(pair).toMatchObject({ col: 1, top: 1 });
    expectNoOverlaps(result.placements);
  });

  it("fills the shortest column first as heights diverge", () => {
    const result = packMasonry(
      [
        natural("tall", 3, 8),
        natural("short", 3, 4),
        natural("next", 3, 2),
      ],
      { fillWidgetId: "photo-frame" },
    );
    const next = result.placements.find((p) => p.widgetId === "next");
    // The second column stack (top 4) is shorter than the first (top 8).
    expect(next).toMatchObject({ col: 4, top: 4 });
    expect(result.complete).toBe(true);
    expectNoOverlaps(result.placements);
  });

  it("stretches an absorber from its resting top to the frame bottom", () => {
    const result = packMasonry([
      natural("content", 6, 9),
      absorber("gallery", 6, 1),
    ]);
    const gallery = result.placements.find((p) => p.widgetId === "gallery");
    expect(gallery).toMatchObject({ top: 9, height: 3, absorber: true });
    expect(result.complete).toBe(true);
    expect(result.maxShortfall).toBe(0);
  });

  it("absorber tiles rescue an uneven skyline to a complete fill", () => {
    const result = packMasonry(
      [natural("left", 3, 10), natural("right", 3, 11.5)],
      { fillWidgetId: "photo-frame" },
    );
    expect(result.complete).toBe(true);
    expect(result.maxShortfall).toBeLessThanOrEqual(FILL_TOLERANCE_UNITS);
    const tiles = result.placements.filter((p) => p.absorber);
    expect(tiles.length).toBeGreaterThan(0);
    expectNoOverlaps(result.placements);
  });

  it("reports overflow instead of exceeding the flow height", () => {
    const result = packMasonry([
      natural("a", 6, 8),
      natural("b", 6, 8),
    ]);
    expect(result.overflowWidgetIds).toEqual(["b"]);
    expect(result.complete).toBe(false);
    expect(
      result.placements.find((p) => p.widgetId === "b"),
    ).toBeUndefined();
  });

  it("overflows an absorber whose minimum height no longer fits", () => {
    const result = packMasonry([
      natural("content", 6, 11.5),
      absorber("gallery", 6, 1),
    ]);
    expect(result.overflowWidgetIds).toEqual(["gallery"]);
    expect(result.complete).toBe(false);
  });

  it("packs into a reduced flow height when the alert band is active", () => {
    const result = packMasonry(
      [natural("a", 6, 4), natural("b", 6, 6)],
      { flowHeight: 10, fillWidgetId: "photo-frame" },
    );
    expect(result.complete).toBe(true);
    expect(result.columnHeights).toEqual(
      Array.from({ length: 6 }, () => 10),
    );
    for (const placement of result.placements) {
      expect(placement.top + placement.height).toBeLessThanOrEqual(10);
    }
  });

  it("displaces the composition tail so a priority item fits", () => {
    const items = [
      natural("gallery", 6, 10),
      natural("tail", 3, 2),
      natural("ephemeral-cam", 6, 2),
    ];
    // Without displacement the 6-wide priority item finds the
    // skyline at 12 in its first columns and overflows.
    const plain = packMasonry(items, { fillWidgetId: "photo-frame" });
    expect(plain.overflowWidgetIds).toEqual(["ephemeral-cam"]);

    const result = packWithDisplacement(
      items,
      new Set(["ephemeral-cam"]),
      { fillWidgetId: "photo-frame" },
    );
    expect(result.displacedWidgetIds).toEqual(["tail"]);
    expect(result.overflowWidgetIds).toEqual([]);
    const cam = result.placements.find(
      (p) => p.widgetId === "ephemeral-cam",
    );
    expect(cam).toMatchObject({ col: 1, top: 10, height: 2 });
    expect(
      result.placements.find((p) => p.widgetId === "tail"),
    ).toBeUndefined();
    expect(result.complete).toBe(true);
    expectNoOverlaps(result.placements);
  });

  it("is deterministic for a given item list", () => {
    const items = [
      natural("clock", 2, 1),
      natural("devops", 4, 1),
      natural("hero", 6, 3.6),
      natural("comic", 3, 2.1),
    ];
    const first = packMasonry(items, { fillWidgetId: "photo-frame" });
    const second = packMasonry(items, { fillWidgetId: "photo-frame" });
    expect(second).toEqual(first);
    expect(first.complete).toBe(true);
    expectNoOverlaps(first.placements);
  });
});
