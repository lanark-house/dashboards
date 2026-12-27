"use client";

import React from "react";

import type { MotionReading } from "../../lib/home-assistant";
import { formatClock, formatTimePM, motionPill } from "../../lib/grid/format";
import type { PhoneReading } from "../../lib/grid/phone";
import { DashboardIcon } from "../atoms/DashboardIcon";

interface HeaderStripProps {
  motion: MotionReading[];
  /** Null when the phone does not report; the strip then omits it. */
  phone: PhoneReading | null;
  /** Null until the client supplies the time (see InformationGrid). */
  now: Date | null;
  /** When the data on show was read, while newer reads are failing. */
  staleSince: string | null;
}

/**
 * Row 1: the clock on the left, the phone battery and motion
 * pulse on the right. Pills come only from real sensor state — a
 * sensor Home Assistant does not report is simply absent from the
 * strip.
 */
export const HeaderStrip: React.FC<HeaderStripProps> = ({
  motion,
  phone,
  now,
  staleSince,
}) => {
  const clock = now ? formatClock(now) : null;
  const pillNow = now ?? new Date();

  return (
    <header
      className="glass-panel grid-card flex items-center justify-between gap-4"
      style={{ gridColumn: "1 / -1", gridRow: 1 }}
    >
      <div className="flex items-baseline gap-3 whitespace-nowrap">
        {clock ? (
          <>
            <span className="text-[30px] font-semibold leading-none tabular-nums">
              {clock.time}
            </span>
            <span className="text-[15px] font-semibold text-[var(--grid-ink-muted)]">
              · {clock.date}
            </span>
          </>
        ) : (
          <span
            aria-hidden
            className="text-[30px] font-semibold leading-none opacity-0"
          >
            11:11 PM
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {staleSince && (
          <span className="grid-pill grid-pill--lavender">
            Feed paused · as of {formatTimePM(staleSince)}
          </span>
        )}
        {phone && (
          <span
            className={`grid-pill grid-pill--${phone.charging ? "frog" : "sky"} tabular-nums`}
          >
            <DashboardIcon
              name="phone"
              size="xs"
              decorative={false}
              label="Phone battery"
            />
            {phone.level}%
            {phone.charging && (
              <DashboardIcon
                name="bolt"
                size="xs"
                decorative={false}
                label="Charging"
              />
            )}
          </span>
        )}
        {motion.map((sensor) => {
          const pill = motionPill(sensor, pillNow);
          return (
            <span key={sensor.label} className={`grid-pill grid-pill--${pill.tone}`}>
              {pill.text}
            </span>
          );
        })}
      </div>
    </header>
  );
};
