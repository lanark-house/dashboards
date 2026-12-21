import { describe, expect, it } from "vitest";

import { packBackfill, PHOTO_FRAME_SIZES } from "./backfill";
import { solveLayout } from "./layout-engine";
import {
  GRID_COLS,
  GRID_ROWS,
  type GridRect,
  type LayoutResult,
} from "./types";
import { DEFAULT_LAYOUT } from "../widgets/config";

function rectCells(rect: GridRect): string[] {
  const cells: string[] = [];
  for (let r = rect.row; r < rect.row + rect.rowSpan; r++) {
    for (let c = rect.col; c < rect.col + rect.colSpan; c++) {
      cells.push(`${c},${r}`);
    }
  }
  return cells;
}

/** Placements + backfill tiles must cover all 72 cells exactly once. */
function expectFullCoverage(result: LayoutResult): void {
  const seen = new Set<string>();
  for (const placement of result.placements) {
    for (const cell of rectCells(placement.rect)) {
      expect(seen.has(cell), `placement overlap at ${cell}`).toBe(false);
      seen.add(cell);
    }
  }
  const tiles = packBackfill(result.emptyRects);
  for (const tile of tiles) {
    expect(
      PHOTO_FRAME_SIZES.some(
        (s) =>
          s.colSpan === tile.rect.colSpan && s.rowSpan === tile.rect.rowSpan,
      ),
      `tile ${JSON.stringify(tile.rect)} is not a photo frame size`,
    ).toBe(true);
    for (const cell of rectCells(tile.rect)) {
      expect(seen.has(cell), `tile overlap at ${cell}`).toBe(false);
      seen.add(cell);
    }
  }
  expect(seen.size).toBe(GRID_COLS * GRID_ROWS);
}

describe("packBackfill", () => {
  it("covers a sparse grid (hero only) completely", () => {
    const result = solveLayout({
      hasUrgentAlert: false,
      staticWidgets: [
        { widgetId: "hero", col: 1, row: 1, colSpan: 6, rowSpan: 2 },
      ],
      dynamicWidgets: [],
    });
    expectFullCoverage(result);
  });

  it("covers the default layout with and without an urgent alert", () => {
    for (const hasUrgentAlert of [false, true]) {
      expectFullCoverage(solveLayout({ ...DEFAULT_LAYOUT, hasUrgentAlert }));
    }
  });

  it("prefers large cohesive frames over unit cells", () => {
    // Rows 3-12 fully empty: the first tile should be a 6x2 frame.
    const result = solveLayout({
      hasUrgentAlert: false,
      staticWidgets: [
        { widgetId: "hero", col: 1, row: 1, colSpan: 6, rowSpan: 2 },
      ],
      dynamicWidgets: [],
    });
    const tiles = packBackfill(result.emptyRects);
    expect(tiles[0].rect).toEqual({ col: 1, row: 3, colSpan: 6, rowSpan: 2 });
    expect(tiles.every((t) => t.rect.colSpan > 1 || t.rect.rowSpan > 1 || t.rect.row > 11)).toBe(
      true,
    );
  });

  it("returns no tiles for a full grid", () => {
    const result = solveLayout({
      hasUrgentAlert: true,
      staticWidgets: [
        { widgetId: "a", col: 1, row: 1, colSpan: 6, rowSpan: 2 },
        { widgetId: "b", col: 1, row: 3, colSpan: 6, rowSpan: 2 },
        { widgetId: "c", col: 1, row: 5, colSpan: 6, rowSpan: 2 },
      ],
      dynamicWidgets: [
        { widgetId: "d", colSpan: 6, rowSpan: 2 },
        { widgetId: "e", colSpan: 6, rowSpan: 2 },
        { widgetId: "f", colSpan: 6, rowSpan: 1 },
        { widgetId: "g", colSpan: 6, rowSpan: 1 },
      ],
    });
    expect(result.emptyRects).toEqual([]);
    expect(packBackfill(result.emptyRects)).toEqual([]);
  });

  it("is deterministic", () => {
    const result = solveLayout({ ...DEFAULT_LAYOUT, hasUrgentAlert: true });
    expect(packBackfill(result.emptyRects)).toEqual(
      packBackfill(result.emptyRects),
    );
  });
});
