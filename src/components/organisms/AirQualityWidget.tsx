"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { Badge } from "../atoms/Badge";
import type { AirQualityData } from "@/lib/air-quality";

const POLL_MS = 300_000;

function fmt(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 10) / 10}`;
}

/**
 * Air quality for Airdrie: US AQI, PM2.5 and PM10 from the
 * Open-Meteo Air Quality API (CAMS), via /api/air-quality.
 * Recreates the MagicMirror MMM-AQI idea without its WAQI token:
 * the data source here needs no key. When the feed is down the
 * card rests on the degraded placard rather than inventing a number.
 * Relevant at home because Chronos has asthma and Alberta wildfire
 * smoke makes AQI a glanceable household signal.
 */
export const AirQualityWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<AirQualityData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/air-quality");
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

  const degraded = !loading && data === null;

  return (
    <StandardWidget
      title="Air Quality"
      size={size}
      loading={loading}
      degraded={degraded}
      degradedStatus="Air quality feed paused"
      icon={<DashboardIcon name="air" size="md" className="text-pastel-sky" />}
    >
      {data ? (
        <div className="flex flex-col justify-center gap-1 p-1 overflow-hidden">
          <div className="flex items-baseline gap-2">
            <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
              {data.usAqi === null ? "—" : Math.round(data.usAqi)}
            </span>
            <span className="font-sans text-xs text-ink-muted">US AQI · Airdrie</span>
            <Badge
              label={data.category}
              variant={data.category === "Good" ? "success" : data.category === "Moderate" ? "neutral" : "warning"}
            />
          </div>
          <span className="truncate font-sans text-xs tabular-nums text-ink-muted">
            PM2.5 {fmt(data.pm25)} µg/m³ · PM10 {fmt(data.pm10)} µg/m³
          </span>
        </div>
      ) : null}
    </StandardWidget>
  );
};
