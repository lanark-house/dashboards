"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { Badge } from "../atoms/Badge";
import {
  formatDegrees,
  formatUntil,
  nextSunEvent,
  type SunPositionData,
} from "../../lib/sun-position";
import { formatTimePM } from "../../lib/grid/format";

const POLL_MS = 60_000;

/**
 * Sun position, from Home Assistant's sun.sun entity via
 * /api/sun-position. Recreates the Home Assistant Sun Card
 * (continued as the Horizon Card) for the Frame: where the sun
 * actually is right now — above or below the horizon, its
 * elevation and azimuth — plus the day's remaining solar events
 * (dawn, sunrise, solar noon, sunset, dusk). Daylight Delta shows
 * the day-length trend; this shows the sun's current place, which
 * near the solstice is a sun that never climbs far. When Home
 * Assistant does not answer the card rests on the degraded
 * placard rather than inventing a position.
 */
export const SunPositionWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<SunPositionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/sun-position");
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
  const next = data ? nextSunEvent(data, new Date()) : null;
  const events = data
    ? (
        [
          ["Dawn", data.nextDawn],
          ["Sunrise", data.nextRising],
          ["Solar noon", data.nextNoon],
          ["Sunset", data.nextSetting],
          ["Dusk", data.nextDusk],
        ] as const
      ).filter(([, at]) => at !== null)
    : [];

  return (
    <StandardWidget
      title="Sun Position"
      size={size}
      loading={loading}
      degraded={degraded}
      degradedStatus="Home feed paused"
      icon={<DashboardIcon name="sun" size="md" className="text-pastel-sun" />}
    >
      {data ? (
        <div className="flex flex-col justify-center gap-1 p-1 overflow-hidden">
          <div className="flex items-baseline gap-2">
            <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
              {formatDegrees(data.elevationDeg)}
            </span>
            <span className="font-sans text-xs text-ink-muted">
              elevation · azimuth {formatDegrees(data.azimuthDeg)}{" "}
              {data.azimuthCompass}
              {data.rising ? " · rising" : " · setting"}
            </span>
            <Badge
              label={data.aboveHorizon ? "Above horizon" : "Below horizon"}
              variant={data.aboveHorizon ? "success" : "neutral"}
            />
          </div>
          <ul className="flex flex-col">
            {events.map(([label, at]) => (
              <li
                key={label}
                className="flex items-baseline justify-between gap-2 py-0.5"
              >
                <span className="truncate font-sans text-xs text-ink-primary">
                  {label}
                </span>
                <span className="shrink-0 font-sans text-xs tabular-nums text-ink-muted">
                  {formatTimePM(at)}
                </span>
              </li>
            ))}
          </ul>
          {next ? (
            <span className="font-sans text-xs text-ink-muted">
              {next.label} in {formatUntil(next.inMinutes)} — the sun
              event the house runs on next.
            </span>
          ) : null}
        </div>
      ) : null}
    </StandardWidget>
  );
};
