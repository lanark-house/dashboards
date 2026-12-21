/**
 * The portrait dashboard grid contract: a strict 6-column x 12-row
 * CSS grid inside the 9:16 frame. All coordinates are 1-based and all
 * spans are integer grid units.
 */
export const GRID_COLS = 6;
export const GRID_ROWS = 12;

/** Rows the conditional urgent alert slot occupies at the top. */
export const ALERT_ROWS = 2;

/** Rows reserved for the anchored static top zone, alert excluded. */
export const STATIC_ZONE_ROWS = 6;

/** The only widget footprints the grid accepts. */
export const ALLOWED_SIZES: readonly GridSize[] = [
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 2, rowSpan: 1 },
  { colSpan: 2, rowSpan: 2 },
  { colSpan: 3, rowSpan: 2 },
  { colSpan: 6, rowSpan: 1 },
  { colSpan: 6, rowSpan: 2 },
];

export interface GridSize {
  colSpan: number;
  rowSpan: number;
}

/** A rectangle on the grid: 1-based top-left corner plus its span. */
export interface GridRect extends GridSize {
  col: number;
  row: number;
}

export type DashboardZone = "alert" | "static" | "dynamic" | "backfill";

export interface WidgetPlacement {
  widgetId: string;
  zone: DashboardZone;
  rect: GridRect;
}

/** A static-zone widget pinned to an explicit anchor. Rows are stated
 * in alert-free coordinates; the engine shifts them when an alert is
 * active. */
export interface StaticWidgetSpec extends GridSize {
  widgetId: string;
  col: number;
  row: number;
}

/** A dynamic-zone widget the engine auto-places into remaining rows. */
export interface DynamicWidgetSpec extends GridSize {
  widgetId: string;
}

export interface LayoutInput {
  hasUrgentAlert: boolean;
  staticWidgets: StaticWidgetSpec[];
  dynamicWidgets: DynamicWidgetSpec[];
}

export interface LayoutResult {
  placements: WidgetPlacement[];
  /** Unoccupied rectangles, decomposed deterministically for the
   * photo-frame backfill. */
  emptyRects: GridRect[];
  /** Dynamic widgets that did not fit; trimmed, never overflowing. */
  overflowWidgetIds: string[];
}
