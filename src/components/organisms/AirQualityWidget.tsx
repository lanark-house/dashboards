"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { Badge } from "../atoms/Badge";
import type { AirQualityData, AqhiData } from "@/lib/air-quality";

const POLL_MS = 300_000;

function fmt(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 10) / 10}`;
}

interface AirQualityResponseData {
  us: AirQualityData | null;
  aqhi: AqhiData | null;
}

/**
 * Air quality for Airdrie, two indices side by side for comparison:
 * the US AQI (0–500) from the Open-Meteo Air Quality API (CAMS) and
 * Canada's AQHI (1–10+) from Home Assistant's Environment Canada
 * sensor, via /api/air-quality. The scales measure differently —
 * concentration bands against health-risk bands — so both numbers
 * carry their own category badge. Recreates the MagicMirror MMM-AQI
 * idea without its WAQI token: neither source needs a key. When both
 * feeds are down the card rests on the degraded placard rather than
 * inventing a number; when one answers, the other rests at "—".
 * Relevant at home because Chronos has asthma and Alberta wildfire
 * smoke makes air quality a glanceable household signal.
 */
export const AirQualityWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<AirQualityResponseData | null>(null);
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
  const us = data?.us ?? null;
  const aqhi = data?.aqhi ?? null;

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
        <div className="flex flex-col justify-center gap-2 p-1 overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-sans text-xs text-ink-muted">
                US AQI · Airdrie
              </span>
              <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
                {us?.usAqi != null ? Math.round(us.usAqi) : "—"}
              </span>
              {us ? (
                <Badge
                  label={us.category}
                  variant={us.category === "Good" ? "success" : us.category === "Moderate" ? "neutral" : "warning"}
                />
              ) : (
                <span className="font-sans text-xs text-ink-muted">No live read</span>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-sans text-xs text-ink-muted">
                AQHI · Canada
              </span>
              <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
                {aqhi ? fmt(aqhi.value) : "—"}
              </span>
              {aqhi ? (
                <Badge
                  label={aqhi.risk}
                  variant={aqhi.risk === "Low risk" ? "success" : aqhi.risk === "Moderate risk" ? "neutral" : aqhi.risk === "High risk" ? "warning" : "error"}
                />
              ) : (
                <span className="font-sans text-xs text-ink-muted">No live read</span>
              )}
            </div>
          </div>
          {us ? (
            <span className="truncate font-sans text-xs tabular-nums text-ink-muted">
              PM2.5 {fmt(us.pm25)} µg/m³ · PM10 {fmt(us.pm10)} µg/m³
            </span>
          ) : null}
          <span className="font-sans text-xs text-ink-muted">
            Open-Meteo CAMS · Environment Canada via Home Assistant
          </span>
        </div>
      ) : null}
    </StandardWidget>
  );
};
