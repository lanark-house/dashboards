"use client";

import React, { useEffect, useState } from "react";

import type { GridData } from "../../lib/home-assistant";
import { GRID_POLL_MS } from "../../lib/grid/config";
import { CameraRow } from "./CameraRow";
import { ComicsCard } from "./ComicsCard";
import { DevOpsStrip } from "./DevOpsStrip";
import { HeaderStrip } from "./HeaderStrip";
import { ScheduleRow } from "./ScheduleRow";
import { TelemetryCard } from "./TelemetryCard";
import { WeatherCard } from "./WeatherCard";

/**
 * The information grid: the dashboard's rendered page. A fixed
 * 1080x1920 six-row grid of live data — header pulse, the weather
 * and telemetry mirrors, live cameras, schedule, comics, and the
 * DevOps strip. Data comes from /api/grid (Home Assistant, read
 * server-side); when the feed is down every card rests on its
 * honest unconfigured state.
 */
export const InformationGrid: React.FC = () => {
  const [data, setData] = useState<GridData | null>(null);
  // The clock starts unset: server-rendered text must not depend
  // on the server's clock, so the header paints its layout
  // placeholder until the client supplies the real time.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/grid");
        const json = (await res.json()) as {
          status: string;
          data: GridData | null;
        };
        if (!cancelled) setData(json.status === "success" ? json.data : null);
      } catch {
        if (!cancelled) setData(null);
      }
    };
    void poll();
    const timer = setInterval(poll, GRID_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setNow(new Date()));
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, []);

  return (
    <main className="dashboard-grid">
      <HeaderStrip
        motion={data?.motion ?? []}
        presence={data?.presence ?? "unknown"}
        presenceName={data?.presenceName ?? "Resident"}
        now={now}
      />
      <WeatherCard data={data} />
      <TelemetryCard data={data} />
      <CameraRow cameras={data?.cameras ?? []} now={now ?? new Date()} />
      <ScheduleRow
        calendarsConfigured={data?.calendarsConfigured ?? false}
        feedDown={!data}
      />
      <ComicsCard />
      <DevOpsStrip />
    </main>
  );
};
