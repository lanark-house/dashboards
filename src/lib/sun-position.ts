// Sun position, parsed from Home Assistant's sun.sun entity.
// The Home Assistant Sun Card (continued as the Horizon Card)
// plots the sun over the horizon with its azimuth, elevation, and
// the day's solar event times; this module gathers the Frame
// version from the one entity that carries all of it: sun.sun,
// whose attributes report elevation, azimuth, whether the sun is
// rising, and the next dawn, sunrise, solar noon, sunset, dusk,
// and solar midnight. Nothing is computed astronomically here and
// nothing is invented: a payload without a usable sun.sun degrades
// the card rather than filling in a position.

export interface SunPositionData {
  /** sun.sun's state: true when its state is "above_horizon". */
  aboveHorizon: boolean;
  /** True while the sun is climbing toward solar noon. */
  rising: boolean;
  /** Solar elevation in degrees, negative below the horizon. */
  elevationDeg: number;
  /** Solar azimuth in degrees, 0 = north, 90 = east. */
  azimuthDeg: number;
  /** 16-point compass label for the azimuth, e.g. "ESE". */
  azimuthCompass: string;
  nextDawn: string | null;
  nextRising: string | null;
  nextNoon: string | null;
  nextSetting: string | null;
  nextDusk: string | null;
  nextMidnight: string | null;
}

interface RawState {
  entity_id?: unknown;
  state?: unknown;
  attributes?: Record<string, unknown>;
}

const COMPASS_16 = [
  "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
] as const;

/** 16-point compass label for an azimuth in degrees. */
export function compassDirection(azimuthDeg: number): string {
  const normalised = ((azimuthDeg % 360) + 360) % 360;
  return COMPASS_16[Math.round(normalised / 22.5) % 16];
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  return Number.isNaN(new Date(value).getTime()) ? null : value;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Parse a Home Assistant /api/states payload into the sun
 * position summary, from the sun.sun entity alone. Returns null
 * when the payload is not a state array, holds no sun.sun, or the
 * entity carries no numeric elevation/azimuth, so callers degrade
 * rather than inventing a position. */
export function parseSunPosition(payload: unknown): SunPositionData | null {
  if (!Array.isArray(payload)) return null;
  const sun = (payload as RawState[]).find(
    (raw) => raw && raw.entity_id === "sun.sun",
  );
  if (!sun) return null;
  const attrs = sun.attributes ?? {};
  const elevation = finiteNumber(attrs.elevation);
  const azimuth = finiteNumber(attrs.azimuth);
  if (elevation === null || azimuth === null) return null;
  return {
    aboveHorizon: sun.state === "above_horizon",
    rising: attrs.rising === true,
    elevationDeg: round1(elevation),
    azimuthDeg: round1(((azimuth % 360) + 360) % 360),
    azimuthCompass: compassDirection(azimuth),
    nextDawn: isoOrNull(attrs.next_dawn),
    nextRising: isoOrNull(attrs.next_rising),
    nextNoon: isoOrNull(attrs.next_noon),
    nextSetting: isoOrNull(attrs.next_setting),
    nextDusk: isoOrNull(attrs.next_dusk),
    nextMidnight: isoOrNull(attrs.next_midnight),
  };
}

export interface SunEvent {
  label: "Sunrise" | "Sunset";
  at: string;
  /** Whole minutes from `now` until the event. */
  inMinutes: number;
}

/** The next sunrise or sunset after `now`, whichever comes first,
 * or null when neither time is reported or both have passed. */
export function nextSunEvent(
  data: Pick<SunPositionData, "nextRising" | "nextSetting">,
  now: Date,
): SunEvent | null {
  const candidates: SunEvent[] = [];
  for (const [label, at] of [
    ["Sunrise", data.nextRising],
    ["Sunset", data.nextSetting],
  ] as const) {
    if (!at) continue;
    const ms = new Date(at).getTime() - now.getTime();
    if (Number.isNaN(ms) || ms < 0) continue;
    candidates.push({ label, at, inMinutes: Math.floor(ms / 60_000) });
  }
  candidates.sort((a, b) => a.inMinutes - b.inMinutes);
  return candidates[0] ?? null;
}

/** Format a minute count as a compact wait: "38m", "4h 12m",
 * "1d 2h". */
export function formatUntil(inMinutes: number): string {
  if (inMinutes < 60) return `${Math.max(inMinutes, 1)}m`;
  const hours = Math.floor(inMinutes / 60);
  const minutes = inMinutes % 60;
  if (hours < 24) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours > 0 ? `${days}d ${restHours}h` : `${days}d`;
}

/** Format a degree value with its sign dropped for azimuth and
 * kept for elevation: "79.2°", "-38.9°". */
export function formatDegrees(value: number): string {
  return `${value.toFixed(1)}°`;
}
