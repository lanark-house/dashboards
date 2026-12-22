"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, WidgetSize } from "../templates/StandardWidget";
import { Typography } from "../atoms/Typography";
import { Badge } from "../atoms/Badge";
import { DashboardIcon } from "../atoms/DashboardIcon";
import type { HomeData } from "@/lib/home-assistant";

const POLL_MS = 60_000;

function formatTemp(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 10) / 10}°`;
}

export const HomeAssistantWidget: React.FC<{ size?: WidgetSize }> = ({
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

  const compact = size === "small" || size === "medium";

  const stats = data
    ? [
        {
          label: "Outside",
          value: `${data.weather.conditionLabel} ${formatTemp(data.weather.temperature)}`,
          tint: "bg-pastel-sky/60",
        },
        {
          label: "Lights",
          value: `${data.lights.on} of ${data.lights.total} on`,
          tint: "bg-pastel-sun/60",
        },
        {
          label: "Blinds",
          value: `${data.covers.open} of ${data.covers.total} open`,
          tint: "bg-pastel-peach/60",
        },
        {
          label: "Sunset",
          value: data.sunset ?? "—",
          tint: "bg-pastel-lavender/60",
        },
      ]
    : [];

  return (
    <StandardWidget
      title="Home Telemetry"
      size={size}
      loading={loading}
      degraded={!loading && data === null}
      degradedStatus="Home feed paused"
      icon={<DashboardIcon name="home" size="md" className="text-pastel-frog" />}
    >
      {data ? (
        compact ? (
          <div className="flex flex-col justify-center gap-1 p-1 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="font-serif-display text-3xl font-semibold tabular-nums text-ink-primary">
                {formatTemp(data.homeTemperature)}
              </span>
              <Badge
                label={data.presence === "home" ? "Home" : "Away"}
                variant={data.presence === "home" ? "success" : "neutral"}
              />
            </div>
            <span className="truncate font-sans text-xs text-ink-muted">
              {data.lights.on} of {data.lights.total} lights ·{" "}
              {data.covers.open} of {data.covers.total} blinds
              {data.sunset ? ` · Sunset ${data.sunset}` : ""}
            </span>
          </div>
        ) : (
        <div className="flex flex-col justify-between h-full gap-2 p-1 overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <Typography variant="caption">Home Temperature</Typography>
              <div className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary mt-0.5">
                {formatTemp(data.homeTemperature)}
              </div>
              {data.climate && (
                <div className="font-sans text-xs text-ink-muted mt-0.5">
                  {data.climate.name}: {formatTemp(data.climate.current)} now,
                  set to {formatTemp(data.climate.target)}
                  {data.climate.action ? ` · ${data.climate.action}` : ""}
                </div>
              )}
            </div>
            <Badge
              label={data.presence === "home" ? "Home" : "Away"}
              variant={data.presence === "home" ? "success" : "neutral"}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className={`${stat.tint} rounded-plate px-2.5 py-2 border border-border-hairline`}
              >
                <div className="font-sans text-[10px] uppercase tracking-widest text-pastel-frog-deep font-semibold">
                  {stat.label}
                </div>
                <div className="font-sans text-xs font-medium text-ink-primary mt-0.5">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
        )
      ) : null}
    </StandardWidget>
  );
};
