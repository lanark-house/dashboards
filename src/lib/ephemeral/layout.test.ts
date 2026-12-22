import { describe, expect, it } from "vitest";

import { packBackfill } from "../grid/backfill";
import { solveLayout } from "../grid/layout-engine";
import { GRID_COLS, GRID_ROWS, type GridRect } from "../grid/types";
import { DEFAULT_LAYOUT } from "../widgets/config";
import { parseEphemeralWidget, toDynamicSpec } from "./widget";

const NOW = Date.parse("2026-12-21T12:00:00.000Z");

const camWidget = (() => {
  const result = parseEphemeralWidget(
    {
      id: "qe2-cam",
      title: "QEII at Highway 566",
      size: "6x2",
      kind: "image",
      payload: {
        url: "https://511.alberta.ca/map/Cctv/184",
        caption: "QEII looking north",
      },
      accent: "sky",
      expiresAt: "2026-12-21T13:00:00.000Z",
    },
    NOW,
  );
  if (!("widget" in result)) throw new Error(result.errors.join("; "));
  return result.widget;
})();

function cellsOf(rect: GridRect): string[] {
  const cells: string[] = [];
  for (let r = rect.row; r < rect.row + rect.rowSpan; r++) {
    for (let c = rect.col; c < rect.col + rect.colSpan; c++) {
      cells.push(`${c},${r}`);
    }
  }
  return cells;
}

describe("ephemeral widgets in the layout solver", () => {
  it("places an ephemeral widget in the dynamic zone and backfills around it", () => {
    const result = solveLayout({
      ...DEFAULT_LAYOUT,
      hasUrgentAlert: false,
      dynamicWidgets: [
        ...DEFAULT_LAYOUT.dynamicWidgets,
        toDynamicSpec(camWidget),
      ],
    });

    expect(result.overflowWidgetIds).toEqual([]);
    const placement = result.placements.find(
      (p) => p.widgetId === "ephemeral-qe2-cam",
    );
    expect(placement).toBeDefined();
    expect(placement?.zone).toBe("dynamic");
    expect(placement?.rect).toMatchObject({ colSpan: 6, rowSpan: 2 });

    // Placements plus backfill tiles tile the whole grid exactly once:
    // no overlap, no gap, nothing past row 12.
    const covered = new Set<string>();
    for (const p of result.placements) {
      for (const cell of cellsOf(p.rect)) {
        expect(covered.has(cell)).toBe(false);
        covered.add(cell);
      }
    }
    for (const tile of packBackfill(result.emptyRects)) {
      for (const cell of cellsOf(tile.rect)) {
        expect(covered.has(cell)).toBe(false);
        covered.add(cell);
      }
    }
    expect(covered.size).toBe(GRID_COLS * GRID_ROWS);
  });

  it("backfill reclaims the ephemeral widget's cells once it expires", () => {
    const withWidget = solveLayout({
      ...DEFAULT_LAYOUT,
      hasUrgentAlert: false,
      dynamicWidgets: [
        ...DEFAULT_LAYOUT.dynamicWidgets,
        toDynamicSpec(camWidget),
      ],
    });
    const camRect = withWidget.placements.find(
      (p) => p.widgetId === "ephemeral-qe2-cam",
    )!.rect;
    const camCells = new Set(cellsOf(camRect));
    const tilesWith = packBackfill(withWidget.emptyRects).flatMap((t) =>
      cellsOf(t.rect),
    );
    // While the widget is active, backfill stays out of its cells.
    expect(tilesWith.some((cell) => camCells.has(cell))).toBe(false);

    const withoutWidget = solveLayout({
      ...DEFAULT_LAYOUT,
      hasUrgentAlert: false,
    });
    const tilesWithout = new Set(
      packBackfill(withoutWidget.emptyRects).flatMap((t) => cellsOf(t.rect)),
    );
    // After expiry the same cells are photo-frame backfill again.
    for (const cell of camCells) {
      expect(tilesWithout.has(cell)).toBe(true);
    }
    expect(tilesWithout.size).toBe(
      tilesWith.length + camCells.size,
    );
  });
});
