"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { Badge } from "../atoms/Badge";
import type { NorthernLightsData } from "@/lib/northern-lights";

const POLL_MS = 300_000;

function fmt(value: number | null, digits = 0): string {
  return value === null ? "—" : value.toFixed(digits);
}

/**
 * Northern lights conditions for Airdrie: the NOAA SWPC planetary
 * K-index with solar wind speed and Bz, via /api/northern-lights.
 * Recreates the Tidbyt community Northern Lights app on the Frame:
 * at Airdrie's latitude a rising Kp is the glanceable "look north
 * tonight" signal, especially through the long Alberta winter
 * night. When NOAA is down the card rests on the degraded placard
 * rather than inventing a number.
 */
export const NorthernLightsWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<NorthernLightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/northern-lights");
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
  const storm = data !== null && data.kp >= 5;

  return (
    <StandardWidget
      title="Northern Lights"
      size={size}
      loading={loading}
      degraded={degraded}
      degradedStatus="Space weather feed paused"
      icon={<DashboardIcon name="aurora" size="md" className="text-pastel-frog" />}
    >
      {data ? (
        <div className="flex flex-col justify-center gap-1 p-1 overflow-hidden">
          <div className="flex items-baseline gap-2">
            <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
              {fmt(data.kp, 1)}
            </span>
            <span className="font-sans text-xs text-ink-muted">Kp · Airdrie</span>
            <Badge
              label={data.gScale ? `${data.gScale} · ${data.outlook}` : data.outlook}
              variant={storm ? "warning" : data.kp >= 4 ? "success" : "neutral"}
            />
          </div>
          <span className="truncate font-sans text-xs tabular-nums text-ink-muted">
            Wind {fmt(data.windSpeedKms)} km/s · Bz {fmt(data.bzNt)} nT
          </span>
        </div>
      ) : null}
    </StandardWidget>
  );
};
