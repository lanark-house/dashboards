import {
  ALERT_ROWS,
  ALLOWED_SIZES,
  GRID_COLS,
  GRID_ROWS,
  STATIC_ZONE_ROWS,
  type GridRect,
  type GridSize,
  type LayoutInput,
  type LayoutResult,
  type WidgetPlacement,
} from "./types";

function assertAllowedSize(widgetId: string, size: GridSize): void {
  const allowed = ALLOWED_SIZES.some(
    (s) => s.colSpan === size.colSpan && s.rowSpan === size.rowSpan,
  );
  if (!allowed) {
    throw new Error(
      `Widget "${widgetId}" declares footprint ${size.colSpan}x${size.rowSpan}, ` +
        `which is not one of the allowed grid sizes`,
    );
  }
}

/**
 * Pure placement solver for the 6x12 portrait grid.
 *
 * Order of placement: the alert slot (rows 1-2 when active), then the
 * anchored static widgets (shifted down by the alert height), then
 * dynamic widgets first-fit into the rows below the static zone.
 * Static placements are validated: an out-of-bounds or overlapping
 * static widget throws, so a bad layout fails fast instead of
 * rendering broken. Dynamic widgets that do not fit are reported as
 * overflow and trimmed. Whatever cells remain are returned as
 * maximal empty rectangles for the photo-frame backfill.
 */
export function solveLayout(input: LayoutInput): LayoutResult {
  const occupied: boolean[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => false),
  );
  const placements: WidgetPlacement[] = [];
  const overflowWidgetIds: string[] = [];

  const alertOffset = input.hasUrgentAlert ? ALERT_ROWS : 0;

  const fits = (rect: GridRect): boolean =>
    rect.col >= 1 &&
    rect.row >= 1 &&
    rect.col + rect.colSpan - 1 <= GRID_COLS &&
    rect.row + rect.rowSpan - 1 <= GRID_ROWS;

  const isFree = (rect: GridRect): boolean => {
    for (let r = rect.row - 1; r < rect.row - 1 + rect.rowSpan; r++) {
      for (let c = rect.col - 1; c < rect.col - 1 + rect.colSpan; c++) {
        if (occupied[r][c]) return false;
      }
    }
    return true;
  };

  const mark = (rect: GridRect): void => {
    for (let r = rect.row - 1; r < rect.row - 1 + rect.rowSpan; r++) {
      for (let c = rect.col - 1; c < rect.col - 1 + rect.colSpan; c++) {
        occupied[r][c] = true;
      }
    }
  };

  if (input.hasUrgentAlert) {
    const alertRect: GridRect = {
      col: 1,
      row: 1,
      colSpan: GRID_COLS,
      rowSpan: ALERT_ROWS,
    };
    placements.push({
      widgetId: "urgent-alert",
      zone: "alert",
      rect: alertRect,
    });
    mark(alertRect);
  }

  for (const spec of input.staticWidgets) {
    assertAllowedSize(spec.widgetId, spec);
    const rect: GridRect = {
      col: spec.col,
      row: spec.row + alertOffset,
      colSpan: spec.colSpan,
      rowSpan: spec.rowSpan,
    };
    if (!fits(rect)) {
      throw new Error(
        `Static widget "${spec.widgetId}" at col ${rect.col}, row ${rect.row} ` +
          `spanning ${rect.colSpan}x${rect.rowSpan} exceeds the ${GRID_COLS}x${GRID_ROWS} grid`,
      );
    }
    if (!isFree(rect)) {
      throw new Error(
        `Static widget "${spec.widgetId}" at col ${rect.col}, row ${rect.row} ` +
          `overlaps an already-placed widget`,
      );
    }
    placements.push({ widgetId: spec.widgetId, zone: "static", rect });
    mark(rect);
  }

  const dynamicStartRow = alertOffset + STATIC_ZONE_ROWS + 1;
  for (const spec of input.dynamicWidgets) {
    assertAllowedSize(spec.widgetId, spec);
    let placed: GridRect | null = null;
    for (
      let row = dynamicStartRow;
      row + spec.rowSpan - 1 <= GRID_ROWS && placed === null;
      row++
    ) {
      for (let col = 1; col + spec.colSpan - 1 <= GRID_COLS; col++) {
        const rect: GridRect = {
          col,
          row,
          colSpan: spec.colSpan,
          rowSpan: spec.rowSpan,
        };
        if (isFree(rect)) {
          placed = rect;
          break;
        }
      }
    }
    if (placed === null) {
      overflowWidgetIds.push(spec.widgetId);
    } else {
      placements.push({ widgetId: spec.widgetId, zone: "dynamic", rect: placed });
      mark(placed);
    }
  }

  return { placements, emptyRects: maximalEmptyRects(occupied), overflowWidgetIds };
}

/**
 * Decomposes the unoccupied cells into maximal rectangles by scanning
 * row-major and growing each rectangle right, then down. The result
 * is deterministic for a given occupancy grid and tiles exactly the
 * unoccupied cells.
 */
export function maximalEmptyRects(occupied: boolean[][]): GridRect[] {
  const covered: boolean[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => false),
  );
  const rects: GridRect[] = [];

  for (let row = 1; row <= GRID_ROWS; row++) {
    for (let col = 1; col <= GRID_COLS; col++) {
      if (occupied[row - 1][col - 1] || covered[row - 1][col - 1]) continue;

      let colSpan = 0;
      while (
        col + colSpan <= GRID_COLS &&
        !occupied[row - 1][col - 1 + colSpan] &&
        !covered[row - 1][col - 1 + colSpan]
      ) {
        colSpan++;
      }

      let rowSpan = 0;
      let canGrow = true;
      while (row + rowSpan <= GRID_ROWS && canGrow) {
        for (let c = col - 1; c < col - 1 + colSpan; c++) {
          if (occupied[row - 1 + rowSpan][c] || covered[row - 1 + rowSpan][c]) {
            canGrow = false;
            break;
          }
        }
        if (canGrow) rowSpan++;
      }

      const rect: GridRect = { col, row, colSpan, rowSpan };
      rects.push(rect);
      for (let r = row - 1; r < row - 1 + rowSpan; r++) {
        for (let c = col - 1; c < col - 1 + colSpan; c++) {
          covered[r][c] = true;
        }
      }
    }
  }

  return rects;
}
