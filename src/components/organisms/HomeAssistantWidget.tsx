"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, WidgetSize } from "../templates/StandardWidget";
import { Typography } from "../atoms/Typography";
import { Badge } from "../atoms/Badge";
import { CloverIcon } from "../atoms/CloverIcon";
import type { HomeData } from "@/lib/home-assistant";

function formatTemp(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 10) / 10}°`;
}

export const HomeAssistantWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetch("/api/home-assistant")
      .then((res) => res.json())
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const stats = data
    ? [
        {
          label: "Outside",
          value: `${data.weather.conditionLabel} ${formatTemp(data.weather.temperature)}`,
          tint: "bg-[#CBDEEC]/60",
        },
        {
          label: "Lights",
          value: `${data.lights.on} of ${data.lights.total} on`,
          tint: "bg-[#F4E6C4]/60",
        },
        {
          label: "Blinds",
          value: `${data.covers.open} of ${data.covers.total} open`,
          tint: "bg-[#F2D7CE]/60",
        },
        {
          label: "Sunset",
          value: data.sunset ?? "—",
          tint: "bg-[#DCD3EC]/60",
        },
      ]
    : [];

  return (
    <StandardWidget title="Home Telemetry" size={size} loading={loading} icon={<CloverIcon className="w-4 h-4 text-[#8EA483]" />}>
      {data ? (
        <div className="flex flex-col justify-between h-full gap-2 p-1 overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <Typography variant="caption">Home Temperature</Typography>
              <div className="font-serif-display text-4xl font-semibold tabular-nums text-[#2C3531] mt-0.5">
                {formatTemp(data.homeTemperature)}
              </div>
              {data.climate && (
                <div className="font-sans text-xs text-[#7A8B7B] mt-0.5">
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
                className={`${stat.tint} rounded-xl px-2.5 py-2 border border-[#7A8B7B]/15`}
              >
                <div className="font-sans text-[10px] uppercase tracking-widest text-[#5C6F5D] font-semibold">
                  {stat.label}
                </div>
                <div className="font-sans text-xs font-medium text-[#2C3531] mt-0.5">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        !loading && (
          <div className="flex items-center justify-center h-full p-1">
            <p className="font-serif-body italic text-sm text-[#7A8B7B] text-center">
              Home data is unavailable right now.
            </p>
          </div>
        )
      )}
    </StandardWidget>
  );
};
