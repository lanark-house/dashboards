import {
  FILL_TOLERANCE_UNITS,
  FRAME_COLS,
  FRAME_HEIGHT_UNITS,
  type MasonryPlacement,
  type MasonryResult,
  type ResolvedItem,
} from "./types";

export interface PackOptions {
  /** Vertical budget for the flow area, in frame units. The alert
   * band, when active, is subtracted by the caller. */
  flowHeight?: number;
  /**
   * Fill template: when a column still falls short after every item
   * is placed, the packer generates absorber tiles for this widgetId
   * (the photo frame) until the fill is complete or `maxTiles` is
   * exhausted.
   */
  fillWidgetId?: string;
  maxFillTiles?: number;
}

const EPSILON = 1e-9;

/**
 * Packs a composition onto the masonry skyline.
 *
 * Natural widgets are placed in composition order: each goes to the
 * span position whose current skyline is lowest (ties break toward
 * the position wasting the least notch volume beneath the item, then
 * leftmost). An item that fits nowhere within the flow height is
 * reported as overflow and trimmed.
 *
 * Absorber widgets are placed afterwards into the remaining skyline:
 * each stretches from its resting top down to the flow height,
 * filling its columns exactly. Finally, generated fill tiles absorb
 * any column still short of the flow height, so a composition the
 * fill can rescue always reports `complete`.
 *
 * Deterministic for a given item list.
 */
export function packMasonry(
  items: ResolvedItem[],
  options: PackOptions = {},
): MasonryResult {
  const flowHeight = options.flowHeight ?? FRAME_HEIGHT_UNITS;
  const skyline = Array.from({ length: FRAME_COLS }, () => 0);
  const placements: MasonryPlacement[] = [];
  const overflowWidgetIds: string[] = [];

  const spanTop = (col: number, colSpan: number): number => {
    let top = 0;
    for (let c = col - 1; c < col - 1 + colSpan; c++) {
      top = Math.max(top, skyline[c]);
    }
    return top;
  };

  const raise = (col: number, colSpan: number, to: number): void => {
    for (let c = col - 1; c < col - 1 + colSpan; c++) {
      skyline[c] = to;
    }
  };

  const bestPosition = (
    colSpan: number,
  ): { col: number; top: number } | null => {
    let best: { col: number; top: number; waste: number } | null = null;
    for (let col = 1; col + colSpan - 1 <= FRAME_COLS; col++) {
      const top = spanTop(col, colSpan);
      let waste = 0;
      for (let c = col - 1; c < col - 1 + colSpan; c++) {
        waste += top - skyline[c];
      }
      if (
        best === null ||
        top < best.top - EPSILON ||
        (Math.abs(top - best.top) <= EPSILON && waste < best.waste - EPSILON)
      ) {
        best = { col, top, waste };
      }
    }
    return best;
  };

  for (const item of items) {
    if (item.absorber) continue;
    const position = bestPosition(item.colSpan);
    if (
      position === null ||
      position.top + item.height > flowHeight + FILL_TOLERANCE_UNITS
    ) {
      overflowWidgetIds.push(item.widgetId);
      continue;
    }
    placements.push({
      key: item.widgetId,
      widgetId: item.widgetId,
      col: position.col,
      colSpan: item.colSpan,
      top: position.top,
      height: item.height,
      absorber: false,
      props: item.props,
    });
    raise(position.col, item.colSpan, position.top + item.height);
  }

  for (const item of items) {
    if (!item.absorber) continue;
    const position = bestPosition(item.colSpan);
    if (position === null) {
      overflowWidgetIds.push(item.widgetId);
      continue;
    }
    const available = flowHeight - position.top;
    if (available < item.minHeight - EPSILON) {
      overflowWidgetIds.push(item.widgetId);
      continue;
    }
    placements.push({
      key: item.widgetId,
      widgetId: item.widgetId,
      col: position.col,
      colSpan: item.colSpan,
      top: position.top,
      height: available,
      absorber: true,
      props: item.props,
    });
    raise(position.col, item.colSpan, flowHeight);
  }

  if (options.fillWidgetId !== undefined) {
    const maxTiles = options.maxFillTiles ?? FRAME_COLS;
    let tiles = 0;
    for (;;) {
      const col = skyline.findIndex(
        (height) => flowHeight - height > FILL_TOLERANCE_UNITS,
      );
      if (col === -1 || tiles >= maxTiles) break;
      const top = skyline[col];
      let colSpan = 1;
      while (
        col + colSpan < FRAME_COLS &&
        Math.abs(skyline[col + colSpan] - top) <= EPSILON
      ) {
        colSpan++;
      }
      tiles++;
      placements.push({
        key: `fill-${tiles}`,
        widgetId: options.fillWidgetId,
        col: col + 1,
        colSpan,
        top,
        height: flowHeight - top,
        absorber: true,
      });
      raise(col + 1, colSpan, flowHeight);
    }
  }

  const maxShortfall = Math.max(
    0,
    ...skyline.map((height) => flowHeight - height),
  );

  return {
    placements,
    overflowWidgetIds,
    displacedWidgetIds: [],
    columnHeights: [...skyline],
    maxShortfall,
    complete:
      overflowWidgetIds.length === 0 &&
      maxShortfall <= FILL_TOLERANCE_UNITS + EPSILON,
  };
}

/**
 * Packs a composition plus priority items (agent-pushed ephemeral
 * widgets) that are allowed to displace persistent content. The
 * items are packed together; while any priority item overflows, the
 * last-placed natural composition item is dropped and the pack is
 * retried, so a priority item takes the space of the composition's
 * tail rather than being trimmed itself. Dropped items are reported
 * as displaced; priority items that still cannot fit after every
 * natural item is dropped are reported as overflow.
 */
export function packWithDisplacement(
  items: ResolvedItem[],
  priorityWidgetIds: ReadonlySet<string>,
  options: PackOptions = {},
): MasonryResult {
  const displacedWidgetIds: string[] = [];
  let current = items;
  for (;;) {
    const result = packMasonry(current, options);
    const blocked = result.overflowWidgetIds.filter((id) =>
      priorityWidgetIds.has(id),
    );
    if (blocked.length === 0) {
      return { ...result, displacedWidgetIds };
    }
    const lastNaturalIndex = current.findLastIndex(
      (item) => !item.absorber && !priorityWidgetIds.has(item.widgetId),
    );
    if (lastNaturalIndex === -1) {
      return { ...result, displacedWidgetIds };
    }
    displacedWidgetIds.push(current[lastNaturalIndex].widgetId);
    current = current.filter((_, index) => index !== lastNaturalIndex);
  }
}
