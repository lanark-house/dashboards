import type { CompositionItem } from "../masonry/types";

/**
 * The default composition: the ordered widget set the dashboard
 * renders when no agent has swapped in an override. The order
 * follows the reference arrangement's rhythm — a full-width
 * utility strip carrying the clock pill, a trio of 2×2 data cards
 * (Weather, Finances, Home Telemetry), the hero art plate, and a
 * bottom band where a small status stack (office temperature over
 * DevOps) sits beside the comics plate at two-thirds width — but
 * it is data, not structure: the masonry packer places any
 * composition it is given, and POST /api/widgets/composition can
 * replace this set wholesale. Every widgetId must exist in
 * registry.ts and every item must select a footprint that widget
 * declares; config.test.ts enforces both, and that the set packs
 * to a complete fill with and without the alert band.
 */
export const DEFAULT_COMPOSITION: CompositionItem[] = [
  { widgetId: "clock", colSpan: 6 },
  { widgetId: "weather", colSpan: 2 },
  { widgetId: "finances", colSpan: 2 },
  { widgetId: "home-telemetry", colSpan: 2 },
  { widgetId: "hero-art", colSpan: 6, height: 4.4 },
  { widgetId: "office-temp", colSpan: 2 },
  {
    widgetId: "iframe",
    colSpan: 4,
    height: 4.6,
    props: { src: "https://m.xkcd.com/", title: "xkcd" },
  },
  { widgetId: "life-work-status", colSpan: 2 },
];
