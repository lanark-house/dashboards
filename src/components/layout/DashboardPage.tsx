"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ClockDivider } from "../templates/ClockDivider";
import { StandardFrame } from "../templates/StandardFrame";
import type { WidgetSize } from "../templates/StandardWidget";
import { ArtCarouselWidget } from "../organisms/ArtCarouselWidget";
import { ComicArtCarouselWidget } from "../organisms/ComicArtCarouselWidget";
import { EphemeralAgentWidget } from "../organisms/EphemeralAgentWidget";
import { FinanceWidget } from "../organisms/FinanceWidget";
import { HomeAssistantWidget } from "../organisms/HomeAssistantWidget";
import { PhotoFrameWidget } from "../organisms/PhotoFrameWidget";
import { SecondaryInfoWidget } from "../organisms/SecondaryInfoWidget";
import { UrgentAlertBanner } from "../organisms/UrgentAlertBanner";
import { HomeFroggyHero } from "../organisms/HomeFroggyHero";
import { WorkPerformanceWidget } from "../organisms/WorkPerformanceWidget";
import { solveLayout } from "../../lib/grid/layout-engine";
import { packBackfill } from "../../lib/grid/backfill";
import type { GridRect } from "../../lib/grid/types";
import type { UrgentAlert } from "../../lib/alerts/store";
import type { PhotoEntry } from "../../lib/photos/catalog";
import { DEFAULT_LAYOUT } from "../../lib/widgets/config";
import { getWidgetDefinition } from "../../lib/widgets/registry";
import {
  ephemeralPlacementId,
  toDynamicSpec,
  type EphemeralWidget,
} from "../../lib/ephemeral/widget";
import { ThemeProvider } from "../providers/ThemeProvider";
import { WidgetErrorBoundary } from "../templates/WidgetErrorBoundary";
import type { LayoutInput } from "../../lib/grid/types";
import type { Season, WeatherTheme } from "../../lib/theme/resolver";

interface PersonalData {
  weather: {
    temp: number | null;
    condition: string;
    summary: string;
    presence?: string;
  };
}

const ALERT_POLL_MS = 15_000;

const EPHEMERAL_POLL_MS =
  getWidgetDefinition("ephemeral-agent").refreshIntervalMs ?? 30_000;

function rectStyle(rect: GridRect): React.CSSProperties {
  return {
    gridColumn: `${rect.col} / span ${rect.colSpan}`,
    gridRow: `${rect.row} / span ${rect.rowSpan}`,
    minWidth: 0,
    minHeight: 0,
  };
}

function sizeForRect(rect: GridRect): WidgetSize {
  if (rect.colSpan >= 3 && rect.rowSpan >= 2) return "xlarge";
  if (rect.colSpan >= 2 && rect.rowSpan >= 2) return "large";
  if (rect.colSpan >= 2) return "medium";
  return "small";
}

interface DashboardPageProps {
  /** Theme overrides, forwarded to the ThemeProvider. Storybook and
   * kiosk diagnostics use them to pin a scene; the live page leaves
   * them unset and resolves the theme from the weather and clock. */
  seasonOverride?: Season | null;
  weatherOverride?: WeatherTheme | null;
  isNight?: boolean;
  /** Layout to solve instead of the default; a sparse layout leaves
   * the dynamic zone to the photo-frame backfill. */
  layout?: LayoutInput;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  seasonOverride,
  weatherOverride,
  isNight,
  layout: layoutProp,
}) => {
  const [personalData, setPersonalData] = useState<PersonalData | null>(null);
  const [alerts, setAlerts] = useState<UrgentAlert[]>([]);
  const [ephemeralWidgets, setEphemeralWidgets] = useState<EphemeralWidget[]>(
    [],
  );
  const [photos, setPhotos] = useState<PhotoEntry[]>([]);

  useEffect(() => {
    fetch("/api/personal")
      .then((res) => res.json())
      .then((json) => setPersonalData(json.data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    fetch("/api/photos")
      .then((res) => res.json())
      .then((json) => setPhotos(json.data?.photos ?? []))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/alerts");
        const json = await res.json();
        if (!cancelled) setAlerts(json.data?.alerts ?? []);
      } catch {
        // Keep the last known alerts; the next poll retries.
      }
    };
    poll();
    const timer = setInterval(poll, ALERT_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/widgets/ephemeral");
        const json = await res.json();
        if (!cancelled) setEphemeralWidgets(json.data?.widgets ?? []);
      } catch {
        // Keep the last known widgets; the next poll retries.
      }
    };
    poll();
    const timer = setInterval(poll, EPHEMERAL_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  // Kiosk hardening: the display is unattended, so page zoom gestures
  // and double-tap zoom are disabled at the document level while the
  // page is mounted. Text selection and the context menu are handled
  // on the root element below.
  useEffect(() => {
    const preventCtrlWheelZoom = (event: WheelEvent) => {
      if (event.ctrlKey) event.preventDefault();
    };
    const preventGestureZoom = (event: Event) => {
      event.preventDefault();
    };
    const preventPinchZoom = (event: TouchEvent) => {
      if (event.touches.length > 1) event.preventDefault();
    };
    const preventDoubleTapZoom = (event: Event) => {
      event.preventDefault();
    };
    document.addEventListener("wheel", preventCtrlWheelZoom, {
      passive: false,
    });
    document.addEventListener("gesturestart", preventGestureZoom);
    document.addEventListener("touchmove", preventPinchZoom, {
      passive: false,
    });
    document.addEventListener("dblclick", preventDoubleTapZoom);
    return () => {
      document.removeEventListener("wheel", preventCtrlWheelZoom);
      document.removeEventListener("gesturestart", preventGestureZoom);
      document.removeEventListener("touchmove", preventPinchZoom);
      document.removeEventListener("dblclick", preventDoubleTapZoom);
    };
  }, []);

  const hasUrgentAlert = alerts.length > 0;
  const baseLayout = layoutProp ?? DEFAULT_LAYOUT;
  // Active ephemeral widgets join the dynamic zone as solver specs,
  // ahead of the photo-frame backfill: the solver places them in the
  // remaining rows and the backfill re-packs around them, reclaiming
  // their cells once they expire and drop out of the poll.
  const layout = useMemo(
    () =>
      solveLayout({
        ...baseLayout,
        hasUrgentAlert,
        dynamicWidgets: [
          ...baseLayout.dynamicWidgets,
          ...ephemeralWidgets.map(toDynamicSpec),
        ],
      }),
    [baseLayout, hasUrgentAlert, ephemeralWidgets],
  );
  const backfillTiles = useMemo(
    () => packBackfill(layout.emptyRects),
    [layout],
  );

  const renderWidget = (widgetId: string, rect: GridRect) => {
    const ephemeral = ephemeralWidgets.find(
      (widget) => ephemeralPlacementId(widget.id) === widgetId,
    );
    if (ephemeral) {
      return (
        <EphemeralAgentWidget
          widget={ephemeral}
          size={sizeForRect(rect)}
        />
      );
    }
    switch (widgetId) {
      case "weather-hero":
        return (
          <HomeFroggyHero
            temp={personalData?.weather.temp ?? null}
            condition={personalData?.weather.condition ?? "Loading"}
            summary={personalData?.weather.summary ?? ""}
            presence={personalData?.weather.presence ?? null}
          />
        );
      case "home-telemetry":
        return <HomeAssistantWidget size={sizeForRect(rect)} />;
      case "finances":
        return <FinanceWidget size={sizeForRect(rect)} />;
      case "life-work-status":
        return <WorkPerformanceWidget size={sizeForRect(rect)} />;
      case "clock":
        return <ClockDivider />;
      case "notes-music":
        return <SecondaryInfoWidget />;
      case "comic-art":
        return <ComicArtCarouselWidget />;
      case "art-carousel":
        return <ArtCarouselWidget />;
      default:
        return null;
    }
  };

  return (
    <ThemeProvider
      weatherCondition={personalData?.weather.condition ?? null}
      seasonOverride={seasonOverride ?? null}
      weatherOverride={weatherOverride ?? null}
      isNight={isNight}
    >
    <main
      onContextMenu={(event) => event.preventDefault()}
      className="w-screen h-screen artistic-background flex items-center justify-center p-3 overflow-hidden select-none touch-manipulation"
    >
      {/* 9:16 Portrait Viewport Container with inset picture frame matte border */}
      <div className="h-full aspect-[9/16] frame-matte bg-surface-canvas/95 border border-surface-border rounded-3xl shadow-2xl overflow-hidden relative">
        <StandardFrame>
          {layout.placements.map((placement) => (
            <div
              key={placement.widgetId}
              style={rectStyle(placement.rect)}
              className="overflow-hidden"
            >
              <WidgetErrorBoundary name={placement.widgetId}>
                {placement.zone === "alert" ? (
                  <UrgentAlertBanner
                    alert={alerts[0]}
                    additionalCount={alerts.length - 1}
                  />
                ) : (
                  renderWidget(placement.widgetId, placement.rect)
                )}
              </WidgetErrorBoundary>
            </div>
          ))}
          {backfillTiles.map((tile, i) => (
            <div
              key={`backfill-${tile.rect.col}-${tile.rect.row}`}
              style={rectStyle(tile.rect)}
              className="overflow-hidden"
            >
              <WidgetErrorBoundary name="photo-backfill">
                <PhotoFrameWidget photos={photos} seed={i} />
              </WidgetErrorBoundary>
            </div>
          ))}
        </StandardFrame>
      </div>
    </main>
    </ThemeProvider>
  );
};
