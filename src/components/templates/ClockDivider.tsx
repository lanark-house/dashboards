"use client";

import React, { useEffect, useState } from "react";
import { CloverIcon } from "../atoms/CloverIcon";

/** The pill's clock readout for a moment: a 12-hour time with an
 * explicit AM/PM indicator, in the device's local timezone (the
 * kiosk host's, America/Edmonton). */
export function clockParts(date: Date): {
  time: string;
  meridiem: "AM" | "PM";
} {
  const hours24 = date.getHours();
  const meridiem = hours24 >= 12 ? "PM" : "AM";
  let hours = hours24 % 12;
  if (hours === 0) hours = 12;
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return { time: `${hours}:${minutes}`, meridiem };
}

export const ClockDivider: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [timeStr, setTimeStr] = useState<string>("");
  const [meridiem, setMeridiem] = useState<string>("");
  const [dateStr, setDateStr] = useState<string>("");

  useEffect(() => {
    let timerId: NodeJS.Timeout;

    const updateClock = () => {
      const now = new Date();
      const parts = clockParts(now);
      setTimeStr(parts.time);
      setMeridiem(parts.meridiem);

      const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
      setDateStr(now.toLocaleDateString('en-US', options));

      const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
      timerId = setTimeout(updateClock, msUntilNextMinute);
    };

    updateClock();
    return () => clearTimeout(timerId);
  }, []);

  return (
    <div className={`w-full h-full flex items-center justify-center select-none ${className}`}>
      <div className="flex items-center gap-3 bg-surface-canvas/90 border border-surface-border px-6 py-2 rounded-pill shadow-md backdrop-blur-md">
        <CloverIcon className="w-4 h-4 text-pastel-frog" />
        <span className="font-serif-display text-2xl font-semibold tracking-wider tabular-nums text-ink-primary">
          {timeStr || "12:00"}
        </span>
        <span className="text-xs uppercase tracking-widest text-ink-muted font-semibold">
          {meridiem || "AM"}
        </span>
        <span className="text-xs uppercase tracking-widest text-ink-muted font-medium border-l border-surface-border pl-3">
          {dateStr || "Today"}
        </span>
      </div>
    </div>
  );
};
