"use client";

import React, { useEffect, useState } from "react";

import type { GridData } from "../../lib/home-assistant";
import { GRID_POLL_MS } from "../../lib/grid/config";
import { isDay } from "../../lib/grid/day-mode";
import { CameraRow } from "./CameraRow";
import { ComicsCard } from "./ComicsCard";
import { DevOpsStrip } from "./DevOpsStrip";
import { GlassFrame } from "./GlassCard";
import { GridCardBoundary } from "./GridCardBoundary";
import { HeaderStrip } from "./HeaderStrip";
import { ScheduleRow } from "./ScheduleRow";
import { TelemetryCard } from "./TelemetryCard";
import { usePolledFeed } from "./usePolledFeed";
import { WeatherCard } from "./WeatherCard";

/**
 * The information grid: the dashboard's rendered page. A fixed
 * 1080x1920 six-row grid of live data — header pulse, the weather
 * and telemetry mirrors, live cameras, notifications and events, comics, and the
 * DevOps strip. Data comes from /api/grid (Home Assistant, read
 * server-side), polled and pushed over its live stream. A failed read keeps the last good data on show,
 * marked stale in the header; the cards rest on their honest
 * unconfigured state only until the first good read. Each card is
 * isolated, so one that throws never takes the page with it. While
 * the sun is up the root carries data-day, which flips the palette
 * tokens in globals.css; the cards themselves know no mode.
 */
export const InformationGrid: React.FC = () => {
  const { data, stale } = usePolledFeed<GridData>(
    "/api/grid",
    GRID_POLL_MS,
    "/api/grid/stream",
  );
  // The clock starts unset: server-rendered text must not depend
  // on the server's clock, so the header paints its layout
  // placeholder until the client supplies the real time.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setNow(new Date()));
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, []);

  return (
    <GlassFrame dataDay={isDay(data)}>
      <GridCardBoundary name="Header" style={{ gridColumn: "1 / -1", gridRow: 1 }}>
        <HeaderStrip
          motion={data?.motion ?? []}
          phone={data?.phone ?? null}
          now={now}
          staleSince={stale ? (data?.fetchedAt ?? null) : null}
        />
      </GridCardBoundary>
      <GridCardBoundary name="Weather" style={{ gridColumn: "1 / span 6", gridRow: 2 }}>
        <WeatherCard data={data} />
      </GridCardBoundary>
      <GridCardBoundary name="Home telemetry" style={{ gridColumn: "7 / span 6", gridRow: 2 }}>
        <TelemetryCard data={data} />
      </GridCardBoundary>
      <CameraRow cameras={data?.cameras ?? []} now={now ?? new Date()} />
      <ScheduleRow
        notifications={data?.notifications ?? []}
        museMessage={data?.museMessage ?? null}
        now={now ?? new Date()}
        feedDown={!data}
      />
      <GridCardBoundary name="Comics" style={{ gridColumn: "1 / -1", gridRow: 5 }}>
        <ComicsCard />
      </GridCardBoundary>
      <GridCardBoundary name="DevOps" style={{ gridColumn: "1 / -1", gridRow: 6 }}>
        <DevOpsStrip />
      </GridCardBoundary>
    </GlassFrame>
  );
};
