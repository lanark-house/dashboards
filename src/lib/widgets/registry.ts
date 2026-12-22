import type { ComponentType } from "react";

import { ClockDivider } from "../../components/templates/ClockDivider";
import { ArtCarouselWidget } from "../../components/organisms/ArtCarouselWidget";
import { ComicArtCarouselWidget } from "../../components/organisms/ComicArtCarouselWidget";
import { EphemeralAgentWidget } from "../../components/organisms/EphemeralAgentWidget";
import { FinanceWidget } from "../../components/organisms/FinanceWidget";
import { HomeAssistantWidget } from "../../components/organisms/HomeAssistantWidget";
import { SecondaryInfoWidget } from "../../components/organisms/SecondaryInfoWidget";
import { HomeFroggyHero } from "../../components/organisms/HomeFroggyHero";
import { WorkPerformanceWidget } from "../../components/organisms/WorkPerformanceWidget";
import type { DashboardZone, GridSize } from "../grid/types";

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
  allowedSizes: GridSize[];
  zone: Exclude<DashboardZone, "backfill">;
  persistence: WidgetPersistence;
  /** Poll interval for the widget's data, or null when the widget is
   * self-contained (clock, carousels). */
  refreshIntervalMs: number | null;
  fallback: WidgetFallback;
}

const define = (definition: WidgetDefinition): WidgetDefinition => definition;

/**
 * The single declarative registry of dashboard widgets. Adding a
 * widget means adding one entry here and one placement in config.ts;
 * the layout engine and the validation tests do the rest.
 */
export const WIDGET_REGISTRY: Record<string, WidgetDefinition> = {
  "weather-hero": define({
    widgetId: "weather-hero",
    component: HomeFroggyHero,
    allowedSizes: [{ colSpan: 6, rowSpan: 2 }],
    zone: "static",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  clock: define({
    widgetId: "clock",
    component: ClockDivider,
    allowedSizes: [
      { colSpan: 6, rowSpan: 1 },
      { colSpan: 2, rowSpan: 1 },
    ],
    zone: "static",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  "home-telemetry": define({
    widgetId: "home-telemetry",
    component: HomeAssistantWidget,
    allowedSizes: [
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 2, rowSpan: 2 },
    ],
    zone: "static",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  finances: define({
    widgetId: "finances",
    component: FinanceWidget,
    allowedSizes: [
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 2, rowSpan: 2 },
    ],
    zone: "static",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "life-work-status": define({
    widgetId: "life-work-status",
    component: WorkPerformanceWidget,
    allowedSizes: [
      { colSpan: 6, rowSpan: 1 },
      { colSpan: 3, rowSpan: 2 },
    ],
    zone: "static",
    persistence: "persistent",
    refreshIntervalMs: 300_000,
    fallback: "degraded-placeholder",
  }),
  "notes-music": define({
    widgetId: "notes-music",
    component: SecondaryInfoWidget,
    allowedSizes: [
      { colSpan: 6, rowSpan: 1 },
      { colSpan: 3, rowSpan: 2 },
    ],
    zone: "dynamic",
    persistence: "persistent",
    refreshIntervalMs: 60_000,
    fallback: "degraded-placeholder",
  }),
  "comic-art": define({
    widgetId: "comic-art",
    component: ComicArtCarouselWidget,
    allowedSizes: [
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 2, rowSpan: 2 },
    ],
    zone: "dynamic",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  "art-carousel": define({
    widgetId: "art-carousel",
    component: ArtCarouselWidget,
    allowedSizes: [
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 2, rowSpan: 2 },
    ],
    zone: "dynamic",
    persistence: "persistent",
    refreshIntervalMs: null,
    fallback: "hide",
  }),
  // Agent-pushed one-off widgets (POST /api/widgets/ephemeral). Each
  // stored widget becomes one dynamic-zone placement under the id
  // `ephemeral-<id>`; this entry carries the shared contract: the
  // footprints an ephemeral widget may declare, the zone it renders
  // in, and how often the page polls for pushes and expiries.
  "ephemeral-agent": define({
    widgetId: "ephemeral-agent",
    component: EphemeralAgentWidget,
    allowedSizes: [
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 6, rowSpan: 2 },
    ],
    zone: "dynamic",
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
