/**
 * The masonry layout contract for the portrait dashboard.
 *
 * The frame keeps six columns, but rows dissolve: every widget
 * declares a column span and a natural height in abstract frame
 * units (the full flow height is FRAME_HEIGHT_UNITS; one unit is
 * roughly one row of the retired 6x12 lattice). Widgets pack tightly
 * onto a per-column skyline at their natural heights, and absorber
 * widgets (art/photo plates) stretch to absorb whatever vertical
 * slack remains, so the frame always fills completely.
 */

/** Columns across the frame. Spans are integers in 1..FRAME_COLS. */
export const FRAME_COLS = 6;

/** Total vertical budget of the flow area, in frame units. */
export const FRAME_HEIGHT_UNITS = 12;

/** Height of the conditional urgent-alert band above the flow. */
export const ALERT_HEIGHT_UNITS = 2;

/**
 * A column counts as filled when its shortfall from the flow height
 * is at most this many units. Absorber stretch is exact, so in
 * practice the tolerance only covers compositions whose natural
 * heights land a hair under the frame height.
 */
export const FILL_TOLERANCE_UNITS = 0.1;

/**
 * How a widget's height behaves under packing:
 * - "natural": renders at its declared height.
 * - "absorber": renders at any height from its minimum upward; the
 *   packer stretches absorbers (and generated fill tiles) to absorb
 *   the slack in their columns.
 */
export type HeightBehaviour = "natural" | "absorber";

/** One footprint a widget may occupy: a column span plus heights. */
export interface WidgetFootprint {
  colSpan: number;
  /** Natural height in frame units. */
  height: number;
  /** Shortest permitted height. Defaults to `height` (exact). */
  minHeight?: number;
  /** Tallest permitted height for a natural widget. Defaults to
   * `height` (exact). Absorbers ignore this: they stretch to fill. */
  maxHeight?: number;
}

/** One entry of a composition: a widget at a chosen footprint. */
export interface CompositionItem {
  widgetId: string;
  colSpan: number;
  /** Height in frame units; defaults to the natural height of the
   * footprint matching `colSpan`. */
  height?: number;
  /** Per-item configuration data for widgets that take any (the
   * iframe widget's `src` and `title`). The widget's registry entry
   * validates it at the swap gate; the render layer passes it to
   * the component as props. Widgets that declare no props contract
   * ignore it. */
  props?: Record<string, unknown>;
}

/** A composition item with its height behaviour resolved from the
 * registry, ready for the packer. */
export interface ResolvedItem extends CompositionItem {
  height: number;
  minHeight: number;
  absorber: boolean;
}

/** A packed widget: where it renders inside the flow area. */
export interface MasonryPlacement {
  /** Unique render key: the widgetId for composition items,
   * `fill-<n>` for generated fill tiles. */
  key: string;
  widgetId: string;
  /** 1-based leftmost column. */
  col: number;
  colSpan: number;
  /** Distance from the top of the flow area, in frame units. */
  top: number;
  /** Rendered height in frame units. Absorbers may exceed their
   * natural height; that stretch is the fill mechanism. */
  height: number;
  absorber: boolean;
  /** The composition item's configuration data, carried through
   * packing so the render layer can hand it to the component. */
  props?: Record<string, unknown>;
}

export interface MasonryResult {
  placements: MasonryPlacement[];
  /** Items that fit nowhere; trimmed, never overflowing. */
  overflowWidgetIds: string[];
  /** Natural items dropped by packWithDisplacement to make room
   * for priority items. Empty for a plain packMasonry call. */
  displacedWidgetIds: string[];
  /** Filled height per column after absorption, in frame units. */
  columnHeights: number[];
  /** Largest per-column shortfall from the flow height. */
  maxShortfall: number;
  /** True when every column fills the flow height within
   * FILL_TOLERANCE_UNITS and nothing overflowed. */
  complete: boolean;
}
