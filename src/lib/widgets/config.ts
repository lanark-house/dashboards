import type { LayoutInput } from "../grid/types";

/**
 * The default dashboard layout: pinned static-zone anchors and the
 * dynamic-zone widgets, in placement order. Anchors are stated in
 * alert-free coordinates (the layout engine shifts them when an
 * urgent alert is active). Every widgetId must exist in registry.ts
 * and every footprint must be one of that widget's allowedSizes;
 * config.test.ts enforces both.
 */
export const DEFAULT_LAYOUT: LayoutInput = {
  hasUrgentAlert: false,
  staticWidgets: [
    { widgetId: "weather-hero", col: 1, row: 1, colSpan: 6, rowSpan: 2 },
    { widgetId: "home-telemetry", col: 1, row: 3, colSpan: 3, rowSpan: 2 },
    { widgetId: "finances", col: 4, row: 3, colSpan: 3, rowSpan: 2 },
    { widgetId: "life-work-status", col: 1, row: 5, colSpan: 6, rowSpan: 1 },
    { widgetId: "clock", col: 1, row: 6, colSpan: 6, rowSpan: 1 },
  ],
  dynamicWidgets: [
    { widgetId: "notes-music", colSpan: 6, rowSpan: 1 },
    { widgetId: "comic-art", colSpan: 3, rowSpan: 2 },
    { widgetId: "art-carousel", colSpan: 3, rowSpan: 2 },
  ],
};
