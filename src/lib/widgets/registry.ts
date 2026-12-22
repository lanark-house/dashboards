import type { ComponentType } from "react";

import { ClockDivider } from "../../components/templates/ClockDivider";
import { ArtCarouselWidget } from "../../components/organisms/ArtCarouselWidget";
import { ComicArtCarouselWidget } from "../../components/organisms/ComicArtCarouselWidget";
import { IframeWidget } from "../../components/organisms/IframeWidget";
import { validateIframeProps } from "./iframe";
import { EphemeralAgentWidget } from "../../components/organisms/EphemeralAgentWidget";
import { FinanceWidget } from "../../components/organisms/FinanceWidget";
import { HeroArtPlate } from "../../components/organisms/HeroArtPlate";
import { HackerNewsWidget } from "../../components/organisms/HackerNewsWidget";
import { HomeAssistantWidget } from "../../components/organisms/HomeAssistantWidget";
import { AirQualityWidget } from "../../components/organisms/AirQualityWidget";
import { NorthernLightsWidget } from "../../components/organisms/NorthernLightsWidget";
import { OfficeTempWidget } from "../../components/organisms/OfficeTempWidget";
import { PhotoFrameWidget } from "../../components/organisms/PhotoFrameWidget";
import { SunPositionWidget } from "../../components/organisms/SunPositionWidget";
import { SecondaryInfoWidget } from "../../components/organisms/SecondaryInfoWidget";
import { WeatherWidget } from "../../components/organisms/WeatherWidget";
import { WorkPerformanceWidget } from "../../components/organisms/WorkPerformanceWidget";
import type {
  HeightBehaviour,
  WidgetFootprint,
} from "../masonry/types";

export type WidgetPersistence = "persistent" | "ephemeral";

/** What a widget renders when its data is unavailable. */
export type WidgetFallback = "degraded-placeholder" | "hide";

export interface WidgetDefinition {
  widgetId: string;
  // Registered components take heterogeneous props (some fetch their
  // own data, some are fed by the page), so the registry stores the
  // component untyped and each render site supplies its props.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
  /** The footprints this widget may occupy in a composition. A
   * composition item is valid only at a declared column span, at a
   * height inside the footprint's permitted range. */
  footprints: WidgetFootprint[];
  /** "natural" widgets render at their declared height; "absorber"
   * widgets stretch to absorb the frame's vertical slack. */
  heightBehaviour: HeightBehaviour;
  persistence: WidgetPersistence;
  /** Poll interval for the widget's data, or null when the widget is
   * self-contained (clock, carousels). */
  refreshIntervalMs: number | null;
  fallback: WidgetFallback;
  /** Swap-gate check for a composition item's `props`, for widgets
   * whose content is configuration (the iframe widget's page).
   * Returns one error per problem; absent for widgets that take no
   * item props. */
  validateProps?: (
    props: Record<string, unknown> | undefined,
  ) => string[];
}

const define = (definition: WidgetDefinition): WidgetDefinition => definition;

/**
 * The single declarative catalog of dashboard widgets. Rendering,
 * composition validation and the agent catalog API all read this
 * registry; adding a widget means adding one entry here.
 */
export const WIDGET_REGISTRY: Record<string, WidgetDefinition> = {
  clock: define({
    widgetId: "clock",
    component: ClockDivider,
    footprints: [
      { colSpan: 2, height: 1 },
      { colSpan: 6, height: 1 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  "life-work-status": define({
    widgetId: "life-work-status",
    component: WorkPerformanceWidget,
    footprints: [
      { colSpan: 4, height: 1 },
      { colSpan: 6, height: 1 },
      { colSpan: 3, height: 2 },
      { colSpan: 2, height: 2.3 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "notes-music": define({
    widgetId: "notes-music",
    component: SecondaryInfoWidget,
    footprints: [
      { colSpan: 6, height: 2 },
      { colSpan: 6, height: 1 },
      { colSpan: 3, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  "hero-art": define({
    widgetId: "hero-art",
    component: HeroArtPlate,
    footprints: [{ colSpan: 6, height: 3.6, minHeight: 3, maxHeight: 4.4 }],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  weather: define({
    widgetId: "weather",
    component: WeatherWidget,
    footprints: [
      { colSpan: 2, height: 2, minHeight: 1.1, maxHeight: 2 },
      { colSpan: 3, height: 2 },
      { colSpan: 6, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  "home-telemetry": define({
    widgetId: "home-telemetry",
    component: HomeAssistantWidget,
    footprints: [
      { colSpan: 2, height: 2, minHeight: 1.1, maxHeight: 2 },
      { colSpan: 3, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  finances: define({
    widgetId: "finances",
    component: FinanceWidget,
    footprints: [
      { colSpan: 2, height: 2, minHeight: 1.1, maxHeight: 2 },
      { colSpan: 3, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "art-carousel": define({
    widgetId: "art-carousel",
    component: ArtCarouselWidget,
    footprints: [
      { colSpan: 6, height: 2.2 },
      { colSpan: 3, height: 2 },
      { colSpan: 2, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  "comic-art": define({
    widgetId: "comic-art",
    component: ComicArtCarouselWidget,
    footprints: [
      { colSpan: 3, height: 2.1, minHeight: 1.8, maxHeight: 2.4 },
      { colSpan: 2, height: 2 },
      { colSpan: 6, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  // A general-purpose embedded page. The page itself is item
  // configuration — props carry an https `src` and a `title` — so
  // one registration serves any embeddable page; the default
  // composition points it at xkcd.
  iframe: define({
    widgetId: "iframe",
    component: IframeWidget,
    footprints: [
      { colSpan: 3, height: 2.1, minHeight: 1.8, maxHeight: 2.4 },
      { colSpan: 2, height: 2 },
      { colSpan: 6, height: 2 },
      { colSpan: 4, height: 4.6, minHeight: 4, maxHeight: 5.2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "degraded-placeholder",
    validateProps: validateIframeProps,
  }),
  // A small status card carrying the office temperature from the
  // Home Assistant feed (the climate entity's current temperature).
  // It sits in the bottom status stack beside the comics plate;
  // the full telemetry card lives further up the frame.
  "air-quality": define({
    widgetId: "air-quality",
    component: AirQualityWidget,
    footprints: [
      { colSpan: 2, height: 2, minHeight: 1.1, maxHeight: 2 },
      { colSpan: 3, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "hacker-news": define({
    widgetId: "hacker-news",
    component: HackerNewsWidget,
    footprints: [
      { colSpan: 2, height: 2 },
      { colSpan: 3, height: 2 },
      { colSpan: 6, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "sun-position": define({
    widgetId: "sun-position",
    component: SunPositionWidget,
    footprints: [
      { colSpan: 2, height: 2 },
      { colSpan: 3, height: 2 },
      { colSpan: 6, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
  "northern-lights": define({
    widgetId: "northern-lights",
    component: NorthernLightsWidget,
    footprints: [
      { colSpan: 2, height: 2, minHeight: 1.1, maxHeight: 2 },
      { colSpan: 3, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "office-temp": define({
    widgetId: "office-temp",
    component: OfficeTempWidget,
    footprints: [{ colSpan: 2, height: 2.3 }],
    heightBehaviour: "natural",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  // The fill widget: photo plates the packer generates to absorb
  // vertical slack, and the one absorber a composition may place
  // explicitly. Its declared height is nominal; placement stretches
  // it from minHeight up to whatever its columns need.
  "photo-frame": define({
    widgetId: "photo-frame",
    component: PhotoFrameWidget,
    footprints: [{ colSpan: 6, height: 2, minHeight: 1 }],
    heightBehaviour: "absorber",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  // Agent-pushed one-off widgets (POST /api/widgets/ephemeral). Each
  // stored widget joins the composition under the id `ephemeral-<id>`;
  // this entry carries the shared contract: the footprints an
  // ephemeral widget may declare and how often the page polls for
  // pushes and expiries. It is a template, not a placeable widget.
  "ephemeral-agent": define({
    widgetId: "ephemeral-agent",
    component: EphemeralAgentWidget,
    footprints: [
      { colSpan: 2, height: 1 },
      { colSpan: 2, height: 2 },
      { colSpan: 3, height: 2 },
      { colSpan: 6, height: 2 },
    ],
    heightBehaviour: "natural",
    persistence: "ephemeral",
    refreshIntervalMs: 30_000,
    fallback: "degraded-placeholder",
  }),
};

export function getWidgetDefinition(widgetId: string): WidgetDefinition {
  const definition = WIDGET_REGISTRY[widgetId];
  if (!definition) {
    throw new Error(
      `Unknown widget "${widgetId}": register it in src/lib/widgets/registry.ts`,
    );
  }
  return definition;
}

/** The footprint a composition item selects, or null when the widget
 * declares no footprint at that column span. */
export function footprintFor(
  definition: WidgetDefinition,
  colSpan: number,
): WidgetFootprint | null {
  return (
    definition.footprints.find((f) => f.colSpan === colSpan) ?? null
  );
}
