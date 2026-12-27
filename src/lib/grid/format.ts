// Time and age formatting for the information grid. Everything
// renders in the house timezone with the casing the design system
// fixes everywhere: "11:35 PM", "MON, DEC 21", "4:36 PM".

export const GRID_TIME_ZONE = "America/Edmonton";

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: GRID_TIME_ZONE,
});

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: GRID_TIME_ZONE,
});

const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  timeZone: GRID_TIME_ZONE,
});

/** "4:36 PM" for an ISO timestamp, or null when unparseable. */
export function formatTimePM(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return timeFormat.format(date);
}

/** The header clock: { time: "11:35 PM", date: "MON, DEC 21" }. */
export function formatClock(date: Date): { time: string; date: string } {
  const parts = dateFormat.formatToParts(date);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    time: timeFormat.format(date),
    date: `${part("weekday")}, ${part("month")} ${part("day")}`.toUpperCase(),
  };
}

const dayOfMonthFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  timeZone: GRID_TIME_ZONE,
});

/** Day of the month ("23") for a forecast step's ISO datetime. */
export function formatDayOfMonth(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return dayOfMonthFormat.format(date);
}

const eventDayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: GRID_TIME_ZONE,
});

/** "TUE, DEC 22 · 1:00 PM" for a community event's start, or null
 * when unparseable. Same casing as the header clock and date. */
export function formatEventWhen(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = eventDayFormat.formatToParts(date);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const day = `${part("weekday")}, ${part("month")} ${part("day")}`.toUpperCase();
  return `${day} · ${timeFormat.format(date)}`;
}

/** Short weekday ("Tue") for a forecast step's ISO datetime. */
export function formatDayShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return dayFormat.format(date);
}

/**
 * Compact age for a last-changed timestamp: "2m", "3h", "2d".
 * Returns null for missing, future, or unparseable timestamps.
 */
export function relativeAge(
  iso: string | null | undefined,
  now: Date,
): string | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const minutes = Math.floor((now.getTime() - then) / 60_000);
  if (minutes < 0) return null;
  if (minutes < 60) return `${Math.max(minutes, 1)}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

/**
 * When something arrived, for a feed line: "just now", "2m ago".
 * The page's clock ticks every few seconds, so an arrival can sit
 * slightly ahead of it; that also reads as "just now".
 */
export function arrivalAge(iso: string, now: Date): string | null {
  const elapsed = now.getTime() - new Date(iso).getTime();
  if (Number.isNaN(elapsed)) return null;
  if (elapsed < 60_000) return "just now";
  return `${relativeAge(iso, now)} ago`;
}

export type PillTone = "frog" | "sky" | "lavender" | "caution" | "alert" | "muted";

export interface MotionPill {
  text: string;
  tone: PillTone;
}

/**
 * The header pulse pill for one motion sensor: active sensors get
 * the Froggy Primary "Active" pill, a sensor that changed within
 * the hour gets its age on Sky, and everything else rests as
 * "Quiet" on the muted tone.
 */
export function motionPill(
  sensor: { label: string; active: boolean; lastChanged: string | null },
  now: Date,
): MotionPill {
  if (sensor.active) return { text: `${sensor.label} Active`, tone: "frog" };
  const age = relativeAge(sensor.lastChanged, now);
  const changedMs = sensor.lastChanged
    ? new Date(sensor.lastChanged).getTime()
    : Number.NaN;
  if (age && !Number.isNaN(changedMs) && now.getTime() - changedMs < 60 * 60_000) {
    return { text: `${sensor.label} ${age}`, tone: "sky" };
  }
  return { text: `${sensor.label} Quiet`, tone: "muted" };
}
