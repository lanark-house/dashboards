"use client";

import React from "react";

import type { GridData } from "../../lib/home-assistant";
import { conditionPlate } from "../../lib/grid/condition-plates";
import { formatDayOfMonth } from "../../lib/grid/format";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { GlassCard, GlassChip } from "./GlassCard";
import { UnconfiguredState } from "./UnconfiguredState";

function round(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)}`;
}

/**
 * Row 2, left: the weather mirror. Current conditions from the
 * Airdrie forecast entity, the day's sunset in the clock's PM
 * casing, and the four-step daily forecast strip along the base.
 * Each forecast tile is a chip of the card's own glass, carrying
 * its day of the month as a small calendar marker in its top-right
 * corner and its condition's Froggy plate at its base.
 * When NOAA puts the aurora within reach of Airdrie (Kp 4+), a
 * sky pill under the conditions line says so — active now, or a
 * watch for tonight / tomorrow night; on quiet nights the card
 * carries no aurora line at all.
 */
export const WeatherCard: React.FC<{ data: GridData | null }> = ({ data }) => {
  return (
  <GlassCard
    className="flex flex-col"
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
            src={conditionPlate(data.weather.condition)}
            alt=""
            width={84}
            height={84}
            className="condition-plate h-[84px] w-[84px] flex-none"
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
        {data.aurora ? (
          <div className="mt-2">
            <span className="grid-pill grid-pill--sky">
              <DashboardIcon name="aurora" size="xs" />
              {data.aurora.label}
            </span>
          </div>
        ) : null}
        {data.weather.forecast.length > 0 && (
          <div className="mt-auto grid grid-cols-4 gap-2 pt-3">
            {data.weather.forecast.map((step) => (
              <GlassChip
                key={step.datetime}
                className="flex h-[136px] flex-col px-2.5 py-2"
              >
                <div className="flex items-start justify-between">
                  <span className="text-[13px] font-bold uppercase tracking-[0.1em]">
                    {step.dayLabel}
                  </span>
                  <span
                    className="calendar-marker text-[11px] font-bold tabular-nums"
                    aria-hidden="true"
                  >
                    <span className="flex flex-1 items-center leading-none">
                      {formatDayOfMonth(step.datetime)}
                    </span>
                  </span>
                </div>
                <div className="mt-0.5 text-[13px] font-medium leading-tight">
                  {step.conditionLabel}
                </div>
                <div className="mt-auto flex items-end justify-between">
                  <div className="text-[15px] leading-tight tabular-nums">
                    <div className="font-semibold">{round(step.high)}°</div>
                    <div className="text-[var(--grid-ink-muted)]">
                      {round(step.low)}°
                    </div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={conditionPlate(step.condition)}
                    alt=""
                    width={60}
                    height={60}
                    className="condition-plate -mb-1 -mr-1.5 h-[60px] w-[60px]"
                  />
                </div>
              </GlassChip>
            ))}
          </div>
        )}
      </>
    )}
  </GlassCard>
  );
};
