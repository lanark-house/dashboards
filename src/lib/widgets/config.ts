import type { CompositionItem } from "../masonry/types";

/**
 * The default composition: the ordered widget set the dashboard
 * renders when no agent has swapped in an override. The order
 * follows the reference arrangement's rhythm — utility strip, a
 * Froggy art plate, the hero art plate, then the data cards
 * (Weather slim beside full-size Home Telemetry and Finance &
 * Assets), with the xkcd iframe plate and the generated photo fill
 * closing the frame — but it is data, not structure: the masonry
 * packer places any composition it is given, and
 * POST /api/widgets/composition can replace this set wholesale.
 * Every widgetId must exist in registry.ts and every item must
 * select a footprint that widget declares; config.test.ts enforces
 * both, and that the set packs to a complete fill with and without
 * the alert band.
 */
export const DEFAULT_COMPOSITION: CompositionItem[] = [
  { widgetId: "clock", colSpan: 2 },
  { widgetId: "life-work-status", colSpan: 4 },
  { widgetId: "art-carousel", colSpan: 6 },
  { widgetId: "hero-art", colSpan: 6 },
  { widgetId: "weather", colSpan: 2 },
  { widgetId: "home-telemetry", colSpan: 2, height: 2 },
  { widgetId: "finances", colSpan: 2, height: 2 },
  {
    widgetId: "iframe",
    colSpan: 2,
    height: 2,
    props: { src: "https://m.xkcd.com/", title: "xkcd" },
  },
];
