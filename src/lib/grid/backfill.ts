import { GRID_COLS, GRID_ROWS, type GridRect, type GridSize } from "./types";

/** Footprints a photo frame may take, largest first. */
export const PHOTO_FRAME_SIZES: readonly GridSize[] = [
  { colSpan: 6, rowSpan: 2 },
  { colSpan: 3, rowSpan: 2 },
  { colSpan: 2, rowSpan: 2 },
  { colSpan: 2, rowSpan: 1 },
  { colSpan: 1, rowSpan: 1 },
];

export interface BackfillTile {
  rect: GridRect;
}

/**
 * Packs the grid's empty rectangles into photo-frame tiles. Scans
 * row-major and, at each uncovered empty cell, takes the largest
 * preferred frame size that fits entirely in uncovered empty cells.
 * Because 1x1 always fits, every empty cell ends up covered: combined
 * with the layout placements the grid is always fully tiled.
 * Deterministic for a given set of empty rectangles.
 */
export function packBackfill(emptyRects: GridRect[]): BackfillTile[] {
  const empty: boolean[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => false),
  );
  for (const rect of emptyRects) {
    for (let r = rect.row - 1; r < rect.row - 1 + rect.rowSpan; r++) {
      for (let c = rect.col - 1; c < rect.col - 1 + rect.colSpan; c++) {
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
          empty[r][c] = true;
        }
      }
    }
  }

  const fitsAt = (col: number, row: number, size: GridSize): boolean => {
    if (col + size.colSpan - 1 > GRID_COLS) return false;
    if (row + size.rowSpan - 1 > GRID_ROWS) return false;
    for (let r = row - 1; r < row - 1 + size.rowSpan; r++) {
      for (let c = col - 1; c < col - 1 + size.colSpan; c++) {
        if (!empty[r][c]) return false;
      }
    }
    return true;
  };

  const tiles: BackfillTile[] = [];
  for (let row = 1; row <= GRID_ROWS; row++) {
    for (let col = 1; col <= GRID_COLS; col++) {
      if (!empty[row - 1][col - 1]) continue;
      const size =
        PHOTO_FRAME_SIZES.find((s) => fitsAt(col, row, s)) ??
        PHOTO_FRAME_SIZES[PHOTO_FRAME_SIZES.length - 1];
      const rect: GridRect = { col, row, ...size };
      tiles.push({ rect });
      for (let r = row - 1; r < row - 1 + size.rowSpan; r++) {
        for (let c = col - 1; c < col - 1 + size.colSpan; c++) {
          empty[r][c] = false;
        }
      }
    }
  }
  return tiles;
}
