"use client";

import React from "react";

import type { GridData } from "../../lib/home-assistant";
import { UnconfiguredState } from "./UnconfiguredState";

function temp(value: number | null): string {
  if (value === null) return "—";
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="flex items-baseline justify-between gap-3 py-[3px]">
    <span className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--grid-ink-muted)]">
      {label}
    </span>
    <span className="text-right text-[15px] font-medium tabular-nums">
      {children}
    </span>
  </div>
);

/**
 * Row 2, right: home telemetry, the weather card's mirror — the
 * headline indoor temperature sits on the right, the detail rows
 * read against it. Doors and locks report their real wiring
 * state: no lock or contact entities exist in Home Assistant
 * today, so the row says so.
 */
export const TelemetryCard: React.FC<{ data: GridData | null }> = ({
  data,
}) => (
  <section
    className="froggy-glass-card flex flex-col"
    style={{ gridColumn: "7 / span 6", gridRow: 2 }}
    aria-label="Home telemetry"
  >
    {!data ? (
      <UnconfiguredState
        title="Telemetry feed paused"
        line="Home Assistant did not answer — no values are shown."
      />
    ) : (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 pt-1">
            {data.climate && (
              <Row label={data.climate.name.replace(/ Thermostat$/, "")}>
                {temp(data.climate.current)}° · set {temp(data.climate.target)}
                ° · {data.climate.action ?? data.climate.mode}
              </Row>
            )}
            <Row label="Humidity">{temp(data.homeHumidity)}%</Row>
            <Row label="Garage">{temp(data.garageTemperature)}°</Row>
            <Row label="Lights">
              {data.lights.on} of {data.lights.total} on
            </Row>
            <Row label="Blinds">
              {data.covers.open} of {data.covers.total} open
            </Row>
            <Row label="Locks">
              {data.locks.configured ? (
                `${data.locks.locked} of ${data.locks.total} locked`
              ) : (
                <span className="text-[var(--grid-pill-lavender)]">
                  Not configured
                </span>
              )}
            </Row>
          </div>
          <div className="text-right">
            <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--grid-ink-muted)]">
              Home Telemetry
            </div>
            <div className="mt-1 text-[72px] font-semibold leading-none tabular-nums">
              {temp(data.homeTemperature)}°
            </div>
            <div className="mt-1 text-[13px] text-[var(--grid-ink-muted)]">
              indoor temperature
            </div>
          </div>
        </div>
      </>
    )}
  </section>
);
