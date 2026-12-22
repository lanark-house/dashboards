"use client";

import React, { useEffect, useMemo, useState } from "react";
import { StandardFrame } from "../templates/StandardFrame";
import type { WidgetSize } from "../templates/StandardWidget";
import { EphemeralAgentWidget } from "../organisms/EphemeralAgentWidget";
import { PhotoFrameWidget } from "../organisms/PhotoFrameWidget";
import { UrgentAlertBanner } from "../organisms/UrgentAlertBanner";
import { packWithDisplacement } from "../../lib/masonry/pack";
import {
  ALERT_HEIGHT_UNITS,
  FRAME_COLS,
  FRAME_HEIGHT_UNITS,
  type CompositionItem,
  type MasonryPlacement,
  type ResolvedItem,
} from "../../lib/masonry/types";
import type { UrgentAlert } from "../../lib/alerts/store";
import type { PhotoEntry } from "../../lib/photos/catalog";
import { DEFAULT_COMPOSITION } from "../../lib/widgets/config";
import {
  getWidgetDefinition,
  type WidgetDefinition,
} from "../../lib/widgets/registry";
import {
  FILL_WIDGET_ID,
  resolveComposition,
} from "../../lib/composition/validate";
import {
  ephemeralPlacementId,
  toResolvedItem,
  type EphemeralWidget,
} from "../../lib/ephemeral/widget";
import { ThemeProvider } from "../providers/ThemeProvider";
import { ArtworkProvider } from "../providers/ArtworkProvider";
import { FROGGY_ARTWORK } from "../../lib/artwork/catalog";
import type { ArtSlot } from "../../lib/artwork/assign";
import { BOTANICAL_PLACARD } from "../organisms/ArtCarouselWidget";
import { COMIC_PLACARD } from "../organisms/ComicArtCarouselWidget";
import { WidgetErrorBoundary } from "../templates/WidgetErrorBoundary";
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

const COMPOSITION_POLL_MS = 30_000;

const EPHEMERAL_POLL_MS =
  getWidgetDefinition("ephemeral-agent").refreshIntervalMs ?? 30_000;

/** Half the 12px gutter, applied as padding inside each positioned
 * box so neighbouring tiles sit 12px apart and the flow keeps a
 * 10px edge inside the frame (the gutter half plus the frame's own
 * 4px padding). */
const GUTTER_HALF = "6px";

function placementStyle(
  placement: MasonryPlacement,
  flowTopUnits: number,
): React.CSSProperties {
  return {
    position: "absolute",
    left: `${((placement.col - 1) / FRAME_COLS) * 100}%`,
    width: `${(placement.colSpan / FRAME_COLS) * 100}%`,
    top: `${((flowTopUnits + placement.top) / FRAME_HEIGHT_UNITS) * 100}%`,
    height: `${(placement.height / FRAME_HEIGHT_UNITS) * 100}%`,
    padding: GUTTER_HALF,
    boxSizing: "border-box",
    minWidth: 0,
    minHeight: 0,
  };
}

function alertBandStyle(): React.CSSProperties {
  return {
    position: "absolute",
    left: 0,
    width: "100%",
    top: 0,
    height: `${(ALERT_HEIGHT_UNITS / FRAME_HEIGHT_UNITS) * 100}%`,
    padding: GUTTER_HALF,
    boxSizing: "border-box",
    minWidth: 0,
    minHeight: 0,
  };
}

function sizeForPlacement(placement: MasonryPlacement): WidgetSize {
  if (placement.colSpan >= 3 && placement.height >= 2) return "xlarge";
  if (placement.colSpan >= 2 && placement.height >= 2) return "large";
  if (placement.colSpan >= 2) return "medium";
  return "small";
}

interface DashboardPageProps {
  /** Theme overrides, forwarded to the ThemeProvider. Storybook and
   * kiosk diagnostics use them to pin a scene; the live page leaves
   * them unset and resolves the theme from the weather and clock. */
  seasonOverride?: Season | null;
  weatherOverride?: WeatherTheme | null;
  isNight?: boolean;
  /** Composition to pack instead of the polled/default one; a sparse
   * composition leaves most of the frame to the photo fill. */
  composition?: CompositionItem[];
  /** Real comic-feed imagery for the comic mat, when a feed supplies
   * it. Empty (the default) leaves the mat on its placard. */
  comicEntries?: PhotoEntry[];
}

const PHOTO_FRAME_PLACARD = {
  title: "The Frame Rests",
  series: "Gallery Placard",
  note: "Every plate in the collection is already on the wall; this frame rests until the rotation turns.",
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  seasonOverride,
  weatherOverride,
  isNight,
  composition: compositionProp,
  comicEntries = [],
}) => {
  const [personalData, setPersonalData] = useState<PersonalData | null>(null);
  const [alerts, setAlerts] = useState<UrgentAlert[]>([]);
  const [storedComposition, setStoredComposition] = useState<
    CompositionItem[] | null
  >(null);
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
        const res = await fetch("/api/widgets/composition");
        const json = await res.json();
        if (!cancelled) {
          setStoredComposition(json.data?.composition ?? null);
        }
      } catch {
        // Keep the last known composition; the next poll retries.
      }
    };
    poll();
    const timer = setInterval(poll, COMPOSITION_POLL_MS);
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
  const flowTop = hasUrgentAlert ? ALERT_HEIGHT_UNITS : 0;
  const composition =
    compositionProp ?? storedComposition ?? DEFAULT_COMPOSITION;

  // The composition is data: persistent items resolve through the
  // registry, active ephemeral widgets join as natural items, and
  // the masonry packer places everything onto the skyline with the
  // photo fill absorbing the slack. An ephemeral widget that finds
  // the frame full displaces the composition's tail rather than
  // being trimmed; a persistent widget that no longer fits (an
  // alert band is active) is trimmed by the packer, never rendered
  // overflowing.
  const layout = useMemo(() => {
    let resolved: ResolvedItem[] = [];
    try {
      resolved = resolveComposition(composition);
    } catch {
      resolved = resolveComposition(DEFAULT_COMPOSITION);
    }
    const ephemeralItems = ephemeralWidgets.map(toResolvedItem);
    return packWithDisplacement(
      [...resolved, ...ephemeralItems],
      new Set(ephemeralItems.map((item) => item.widgetId)),
      {
        flowHeight: FRAME_HEIGHT_UNITS - flowTop,
        fillWidgetId: FILL_WIDGET_ID,
      },
    );
  }, [composition, ephemeralWidgets, flowTop]);

  // The render-cycle artwork slots, in priority order: the gallery
  // plate and the comic mat (named composition widgets) draw before
  // the generated photo fill, and the provider holds the hero
  // plate's artwork out of every pool. Slots the pools cannot cover
  // render their placard — artwork never repeats on screen.
  const artSlots = useMemo<ArtSlot[]>(() => {
    const slots: ArtSlot[] = [];
    const placedIds = new Set(layout.placements.map((p) => p.widgetId));
    if (placedIds.has("art-carousel")) {
      slots.push({
        slotId: "art-carousel",
        pool: FROGGY_ARTWORK,
        want: 3,
        placard: BOTANICAL_PLACARD,
      });
    }
    if (placedIds.has("comic-art")) {
      slots.push({
        slotId: "comic-art",
        pool: comicEntries,
        want: 3,
        placard: COMIC_PLACARD,
      });
    }
    layout.placements
      .filter((p) => p.widgetId === FILL_WIDGET_ID)
      .forEach((placement, i) => {
        slots.push({
          slotId: placement.key,
          pool: photos,
          want: 2,
          offset: i,
          placard: PHOTO_FRAME_PLACARD,
        });
      });
    return slots;
  }, [layout, photos, comicEntries]);

  const heroPlaced = layout.placements.some(
    (p) => p.widgetId === "hero-art",
  );

  const renderPlacement = (placement: MasonryPlacement) => {
    const ephemeral = ephemeralWidgets.find(
      (widget) => ephemeralPlacementId(widget.id) === placement.widgetId,
    );
    if (ephemeral) {
      return (
        <EphemeralAgentWidget
          widget={ephemeral}
          size={sizeForPlacement(placement)}
        />
      );
    }
    if (placement.widgetId === FILL_WIDGET_ID) {
      return <PhotoFrameWidget slotId={placement.key} />;
    }
    let definition: WidgetDefinition;
    try {
      definition = getWidgetDefinition(placement.widgetId);
    } catch {
      return null;
    }
    const Component = definition.component;
    // Item props (the iframe widget's page, today) ride the
    // placement from the composition item to the component.
    return <Component size={sizeForPlacement(placement)} {...placement.props} />;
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
      className="w-screen h-screen artistic-background flex items-center justify-center p-1.5 overflow-hidden select-none touch-manipulation"
    >
      {/* 9:16 Portrait Viewport Container with inset picture frame matte border */}
      <div className="h-full aspect-[9/16] frame-matte bg-surface-canvas/95 border border-border-hairline rounded-frame shadow-2xl overflow-hidden relative">
        <StandardFrame>
          <ArtworkProvider slots={artSlots} heroPlaced={heroPlaced}>
          {hasUrgentAlert && (
            <div style={alertBandStyle()}>
              <div className="h-full w-full overflow-hidden">
                <WidgetErrorBoundary name="urgent-alert">
                  <UrgentAlertBanner
                    alert={alerts[0]}
                    additionalCount={alerts.length - 1}
                  />
                </WidgetErrorBoundary>
              </div>
            </div>
          )}
          {layout.placements.map((placement) => (
            <div
              key={placement.key}
              style={placementStyle(placement, flowTop)}
              className="overflow-hidden"
            >
              <WidgetErrorBoundary name={placement.widgetId}>
                {renderPlacement(placement)}
              </WidgetErrorBoundary>
            </div>
          ))}
          </ArtworkProvider>
        </StandardFrame>
      </div>
    </main>
    </ThemeProvider>
  );
};
