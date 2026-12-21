import { describe, expect, it } from "vitest";

import { solveLayout } from "./layout-engine";
import {
  GRID_COLS,
  GRID_ROWS,
  type LayoutResult,
  type StaticWidgetSpec,
} from "./types";

const hero: StaticWidgetSpec = {
  widgetId: "hero",
  col: 1,
  row: 1,
  colSpan: 6,
  rowSpan: 2,
};
const telemetry: StaticWidgetSpec = {
  widgetId: "telemetry",
  col: 1,
  row: 3,
  colSpan: 3,
  rowSpan: 2,
};
const finances: StaticWidgetSpec = {
  widgetId: "finances",
  col: 4,
  row: 3,
  colSpan: 3,
  rowSpan: 2,
};
const status: StaticWidgetSpec = {
  widgetId: "status",
  col: 1,
  row: 5,
  colSpan: 6,
  rowSpan: 1,
};
const baseStatics = [hero, telemetry, finances, status];

/** Cells covered by a result's placements; fails on any overlap. */
function coveredCells(result: LayoutResult): Set<string> {
  const cells = new Set<string>();
  for (const placement of result.placements) {
    const { col, row, colSpan, rowSpan } = placement.rect;
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        const key = `${c},${r}`;
        expect(cells.has(key), `overlap at ${key}`).toBe(false);
        cells.add(key);
      }
    }
  }
  return cells;
}

/** Placements plus empty rects must tile the whole grid exactly. */
function expectExactTiling(result: LayoutResult): void {
  const cells = coveredCells(result);
  for (const rect of result.emptyRects) {
    for (let r = rect.row; r < rect.row + rect.rowSpan; r++) {
      for (let c = rect.col; c < rect.col + rect.colSpan; c++) {
        const key = `${c},${r}`;
        expect(cells.has(key), `empty rect overlaps placement at ${key}`).toBe(
          false,
        );
        cells.add(key);
      }
    }
  }
  expect(cells.size).toBe(GRID_COLS * GRID_ROWS);
}

describe("solveLayout", () => {
  it("places the static zone at its anchors and dynamics below it", () => {
    const result = solveLayout({
      hasUrgentAlert: false,
      staticWidgets: baseStatics,
      dynamicWidgets: [{ widgetId: "comic", colSpan: 3, rowSpan: 2 }],
    });

    expect(result.overflowWidgetIds).toEqual([]);
    const byId = new Map(result.placements.map((p) => [p.widgetId, p]));
    expect(byId.get("hero")?.rect).toEqual({
      col: 1,
      row: 1,
      colSpan: 6,
      rowSpan: 2,
    });
    expect(byId.get("telemetry")?.rect.row).toBe(3);
    expect(byId.get("comic")?.rect).toEqual({
      col: 1,
      row: 7,
      colSpan: 3,
      rowSpan: 2,
    });
    expectExactTiling(result);
  });

  it("injects the alert at rows 1-2 and shifts every zone down", () => {
    const result = solveLayout({
      hasUrgentAlert: true,
      staticWidgets: baseStatics,
      dynamicWidgets: [{ widgetId: "comic", colSpan: 3, rowSpan: 2 }],
    });

    const byId = new Map(result.placements.map((p) => [p.widgetId, p]));
    expect(byId.get("urgent-alert")?.rect).toEqual({
      col: 1,
      row: 1,
      colSpan: 6,
      rowSpan: 2,
    });
    expect(byId.get("urgent-alert")?.zone).toBe("alert");
    expect(byId.get("hero")?.rect.row).toBe(3);
    expect(byId.get("status")?.rect.row).toBe(7);
    expect(byId.get("comic")?.rect.row).toBe(9);
    expectExactTiling(result);
  });

  it("rejects overlapping static widgets", () => {
    expect(() =>
      solveLayout({
        hasUrgentAlert: false,
        staticWidgets: [hero, { ...telemetry, row: 2 }],
        dynamicWidgets: [],
      }),
    ).toThrow(/overlaps/);
  });

  it("rejects out-of-bounds static widgets, including alert-shifted ones", () => {
    expect(() =>
      solveLayout({
        hasUrgentAlert: false,
        staticWidgets: [{ ...hero, col: 2 }],
        dynamicWidgets: [],
      }),
    ).toThrow(/exceeds/);

    expect(() =>
      solveLayout({
        hasUrgentAlert: true,
        staticWidgets: [
          { widgetId: "low", col: 1, row: 6, colSpan: 6, rowSpan: 2 },
          { widgetId: "lower", col: 1, row: 11, colSpan: 6, rowSpan: 1 },
        ],
        dynamicWidgets: [],
      }),
    ).toThrow(/exceeds/);
  });

  it("rejects footprints outside the allowed sizes", () => {
    expect(() =>
      solveLayout({
        hasUrgentAlert: false,
        staticWidgets: [
          { widgetId: "odd", col: 1, row: 1, colSpan: 4, rowSpan: 4 },
        ],
        dynamicWidgets: [],
      }),
    ).toThrow(/not one of the allowed grid sizes/);
  });

  it("trims dynamic widgets that cannot fit instead of overflowing", () => {
    const fillers = Array.from({ length: 6 }, (_, i) => ({
      widgetId: `filler-${i}`,
      colSpan: 6,
      rowSpan: 1,
    }));
    const result = solveLayout({
      hasUrgentAlert: true,
      staticWidgets: baseStatics,
      dynamicWidgets: [
        ...fillers,
        { widgetId: "one-too-many", colSpan: 6, rowSpan: 1 },
      ],
    });

    // Alert layout leaves dynamic rows 9-12: four 6x1 rows fit.
    expect(result.overflowWidgetIds).toEqual([
      "filler-4",
      "filler-5",
      "one-too-many",
    ]);
    for (const placement of result.placements) {
      expect(placement.rect.row + placement.rect.rowSpan - 1).toBeLessThanOrEqual(
        GRID_ROWS,
      );
    }
    expectExactTiling(result);
  });

  it("is deterministic for identical input", () => {
    const input = {
      hasUrgentAlert: true,
      staticWidgets: baseStatics,
      dynamicWidgets: [
        { widgetId: "comic", colSpan: 3, rowSpan: 2 },
        { widgetId: "art", colSpan: 2, rowSpan: 2 },
      ],
    };
    expect(solveLayout(input)).toEqual(solveLayout(input));
  });
});
