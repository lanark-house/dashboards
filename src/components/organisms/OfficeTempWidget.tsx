"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, WidgetSize } from "../templates/StandardWidget";
import { DashboardIcon } from "../atoms/DashboardIcon";
import type { HomeData } from "@/lib/home-assistant";

const POLL_MS = 60_000;

function formatTemp(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 10) / 10}°`;
}

/**
 * The office temperature as a small status card: the current
 * temperature from the house's Home Assistant climate entity (the
 * indoor temperature sensor is the fallback), with the thermostat's
 * own name and setpoint as the subline. Every value comes from the
 * same /api/home-assistant payload the telemetry widget reads;
 * when the feed is down the card rests on the degraded placard
 * rather than inventing a number.
 */
export const OfficeTempWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/home-assistant");
        const json = await res.json();
        if (!cancelled && json.data) setData(json.data);
      } catch {
        // Keep the last known data; the next poll retries.
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const current = data?.climate?.current ?? data?.homeTemperature ?? null;
  const label = data?.climate?.name ?? "Indoor";

  return (
    <StandardWidget
      title="Office Temp"
      size={size}
      loading={loading}
      degraded={!loading && (data === null || current === null)}
      degradedStatus="Home feed paused"
      icon={<DashboardIcon size="md" className="text-pastel-peach" />}
    >
      {data && current !== null ? (
        <div className="flex flex-col justify-center gap-1 p-1 overflow-hidden">
          <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
            {formatTemp(current)}
          </span>
          <span className="truncate font-sans text-xs text-ink-muted">
            {label}
            {data.climate
              ? ` · set to ${formatTemp(data.climate.target)}${
                  data.climate.action ? ` · ${data.climate.action}` : ""
                }`
              : ""}
          </span>
        </div>
      ) : null}
    </StandardWidget>
  );
};
