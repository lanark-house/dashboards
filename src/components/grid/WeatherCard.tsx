"use client";

import React from "react";

import type { GridData } from "../../lib/home-assistant";
import { formatDayOfMonth } from "../../lib/grid/format";
import { UnconfiguredState } from "./UnconfiguredState";

/** The Froggy micro-badge per condition: a real plate from the
 * Froggy set, rendered at badge size — never a full art plate. */
const CONDITION_BADGES: Record<string, string> = {
  snowy: "/froggy/webp/hero-snow-flat.webp",
  "snowy-rainy": "/froggy/webp/hero-snow-flat.webp",
  rainy: "/froggy/webp/hero-rain-watercolor.webp",
  pouring: "/froggy/webp/hero-rain-watercolor.webp",
  fog: "/froggy/webp/hero-fog.webp",
  windy: "/froggy/webp/hero-wind.webp",
  "windy-variant": "/froggy/webp/hero-wind.webp",
  "clear-night": "/froggy/webp/hero-night-watercolor.webp",
  lightning: "/froggy/webp/hero-thunderstorm-watercolor.webp",
  "lightning-rainy": "/froggy/webp/hero-thunderstorm-watercolor.webp",
  hail: "/froggy/webp/hero-thunderstorm-watercolor.webp",
  sunny: "/froggy/webp/icon-sunny-chronos.webp",
  partlycloudy: "/froggy/webp/icon-partly-cloudy.webp",
};

const FALLBACK_BADGE = "/froggy/webp/icon-sleepy-frog.webp";

function round(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)}`;
}

/**
 * Row 2, left: the weather mirror. Current conditions from the
 * Airdrie forecast entity, the day's sunset in the clock's PM
 * casing, and the four-step daily forecast strip along the base.
 * Each forecast tile carries its day of the month as a small
 * calendar marker in its top-right corner.
 */
export const WeatherCard: React.FC<{ data: GridData | null }> = ({ data }) => {
  return (
  <section
    className="froggy-glass-card flex flex-col"
    style={{ gridColumn: "1 / span 6", gridRow: 2 }}
    aria-label="Weather"
  >
    {!data ? (
      <UnconfiguredState
        title="Weather feed paused"
        line="Home Assistant did not answer — no values are shown."
      />
    ) : (
      <>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--grid-ink-muted)]">
              Weather · Airdrie
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-[72px] font-semibold leading-none tabular-nums">
                {round(data.weather.temperature)}°
              </span>
              <span className="text-[24px] font-medium">
                {data.weather.conditionLabel}
              </span>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={CONDITION_BADGES[data.weather.condition] ?? FALLBACK_BADGE}
            alt=""
            width={60}
            height={60}
            className="h-[60px] w-[60px] rounded-[var(--inner-radius)] object-cover"
          />
        </div>
        <div className="mt-2 text-[15px] text-[var(--grid-ink-muted)]">
          Wind {round(data.weather.windSpeed)} km/h · Humidity{" "}
          {round(data.weather.humidity)}% · Visibility{" "}
          {data.weather.visibility === null
            ? "—"
            : `${data.weather.visibility} km`}
          {data.sunset ? ` · Sunset ${data.sunset}` : ""}
        </div>
        {data.weather.forecast.length > 0 && (
          <div className="mt-auto grid grid-cols-4 gap-2 pt-3">
            {data.weather.forecast.map((step) => (
              <div
                key={step.datetime}
                className="relative rounded-[var(--inner-radius)] bg-white/10 px-2.5 py-2"
              >
                <span
                  className="absolute right-2 top-2 flex h-[22px] w-[19px] flex-col items-center overflow-hidden rounded-[4px] border border-white/25 bg-white/5"
                  aria-hidden="true"
                >
                  <span className="h-[5px] w-full bg-white/20" />
                  <span className="flex flex-1 items-center text-[10px] font-bold leading-none tabular-nums">
                    {formatDayOfMonth(step.datetime)}
                  </span>
                </span>
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--grid-ink-muted)]">
                  {step.dayLabel}
                </div>
                <div className="truncate pr-6 text-[13px] font-medium">
                  {step.conditionLabel}
                </div>
                <div className="text-[13px] tabular-nums text-[var(--grid-ink-muted)]">
                  {round(step.high)}° / {round(step.low)}°
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    )}
  </section>
  );
};
