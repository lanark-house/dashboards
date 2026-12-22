"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { Badge } from "../atoms/Badge";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { isDegradedWeather, postureLabel } from "../../lib/widgets/froggy-hero";

const POLL_MS = 60_000;

interface WeatherData {
  temp: number | null;
  condition: string;
  summary: string;
  presence?: string;
  location?: string;
}

/**
 * The dashboard's single weather data widget: current temperature,
 * condition and a one-line summary from /api/personal. At the
 * compact footprint it renders as a slim placard (temperature,
 * condition, presence); at larger footprints the summary gets its
 * own line. The seasonal artwork lives on the hero art plate, not
 * here.
 */
export const WeatherWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/personal");
        const json = await res.json();
        if (!cancelled && json.data?.weather) setData(json.data.weather);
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

  const degraded =
    !loading &&
    (data === null || isDegradedWeather(data.temp, data.condition));
  const compact = size === "small" || size === "medium";
  const presence = data?.presence ?? null;

  return (
    <StandardWidget
      title="Weather"
      size={size}
      loading={loading}
      degraded={degraded}
      degradedStatus="Weather feed paused"
      icon={<DashboardIcon name="weather" size="md" className="text-pastel-sky" />}
    >
      {data && !degraded ? (
        compact ? (
          <div className="flex items-center justify-between gap-2 p-1 overflow-hidden">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="font-serif-display text-3xl font-semibold tabular-nums text-ink-primary">
                {data.temp === null ? "—" : `${Math.round(data.temp)}°C`}
              </span>
              <span className="truncate font-serif-display text-lg text-pastel-terracotta">
                {data.condition}
              </span>
            </div>
            <Badge
              label={postureLabel(presence)}
              variant={presence === "home" ? "success" : "neutral"}
            />
          </div>
        ) : (
          <div className="flex flex-col justify-between h-full gap-2 p-1 overflow-hidden">
            <div className="flex items-start justify-between">
              <div className="flex min-w-0 items-baseline gap-3">
                <span className="font-serif-display text-5xl font-semibold tabular-nums text-ink-primary">
                  {data.temp === null ? "—" : `${Math.round(data.temp)}°C`}
                </span>
                <span className="truncate font-serif-display text-2xl text-pastel-terracotta">
                  {data.condition}
                </span>
              </div>
              <Badge
                label={postureLabel(presence)}
                variant={presence === "home" ? "success" : "neutral"}
              />
            </div>
            <p className="line-clamp-2 font-serif-body text-sm italic leading-snug text-ink-muted">
              {data.summary}
            </p>
          </div>
        )
      ) : null}
    </StandardWidget>
  );
};
