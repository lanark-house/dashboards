// Server-side aurora notice for the weather card, from NOAA SWPC
// (no key required): the current planetary K-index and the 3-day
// Kp forecast. The notice exists only when the aurora is worth
// stepping outside for from Airdrie — Kp 4 or better, now or in
// tonight's / tomorrow night's forecast — and is null otherwise,
// so the weather card stays quiet on ordinary nights. When NOAA
// does not answer, getAuroraNotice returns null rather than
// inventing a value.

/** Kp at or above which the aurora is a realistic Airdrie sight:
 * a northern-horizon glow around Kp 4, overhead during a G-scale
 * storm (Kp ≥ 5). */
export const AURORA_NOTICE_KP = 4;

export interface AuroraNotice {
  kind: "active" | "watch";
  kp: number;
  /** NOAA geomagnetic storm scale ("G1".."G5"), or null below Kp 5. */
  gScale: string | null;
  /** The pill text, fully formed: "Aurora watch tomorrow night · Kp 5 (G1)". */
  label: string;
}

export function gScaleForKp(kp: number | null): string | null {
  if (kp === null || !Number.isFinite(kp) || kp < 5) return null;
  if (kp < 6) return "G1";
  if (kp < 7) return "G2";
  if (kp < 8) return "G3";
  if (kp < 9) return "G4";
  return "G5";
}

/** "5" for 5.00, "4.3" for 4.33 — Kp as the forecast prints it. */
export function formatKp(kp: number): string {
  return `${Math.round(kp * 10) / 10}`;
}

interface KpEntry {
  time_tag?: string;
  Kp?: number | string;
}

/** The Kp product is a list of 3-hour entries (objects in the current
 * format; older rows were arrays with a header row). Take the last
 * entry carrying a numeric Kp. */
export function parseKp(payload: unknown): { kp: number; observedAt: string } | null {
  if (!Array.isArray(payload)) return null;
  for (let i = payload.length - 1; i >= 0; i--) {
    const row = payload[i] as KpEntry | unknown[];
    if (Array.isArray(row)) {
      const kp = Number(row[1]);
      if (row.length >= 2 && Number.isFinite(kp)) {
        return { kp, observedAt: String(row[0] ?? "") };
      }
      continue;
    }
    if (row && typeof row === "object") {
      const kp = Number((row as KpEntry).Kp);
      if (Number.isFinite(kp)) {
        return { kp, observedAt: String((row as KpEntry).time_tag ?? "") };
      }
    }
  }
  return null;
}

export interface KpForecastBlock {
  /** UTC instant the 3-hour block starts. */
  startUtc: Date;
  kp: number;
}

const MONTH_INDEX: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

const MONTH_PATTERN = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";

/**
 * Parse the "NOAA Kp index breakdown" table from SWPC's 3-day
 * forecast text: three day columns of 3-hour Kp values, some
 * carrying a "(G1)" suffix. Returns one block per value, or an
 * empty list when the table is not found.
 */
export function parseKpForecast(text: string): KpForecastBlock[] {
  const lines = text.split("\n");
  const titleIdx = lines.findIndex((line) =>
    line.includes("NOAA Kp index breakdown"),
  );
  if (titleIdx < 0) return [];
  const yearMatch = lines[titleIdx].match(/(\d{4})\s*$/);
  if (!yearMatch) return [];
  const baseYear = Number(yearMatch[1]);

  const headerPattern = new RegExp(
    `^\\s*(${MONTH_PATTERN})\\s+(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{1,2})\\s*$`,
  );
  let columns: { month: number; day: number; year: number }[] | null = null;
  let headerIdx = -1;
  for (let i = titleIdx + 1; i < Math.min(lines.length, titleIdx + 6); i++) {
    const m = lines[i].match(headerPattern);
    if (m) {
      const firstMonth = MONTH_INDEX[m[1]];
      columns = [0, 1, 2].map((col) => {
        const month = MONTH_INDEX[m[1 + col * 2]];
        const day = Number(m[2 + col * 2]);
        return {
          month,
          day,
          year: month < firstMonth ? baseYear + 1 : baseYear,
        };
      });
      headerIdx = i;
      break;
    }
  }
  if (!columns) return [];

  const blocks: KpForecastBlock[] = [];
  const rowPattern = /^(\d{2})-(\d{2})UT\s+(.*)$/;
  const valuePattern = /(\d+(?:\.\d+)?)(?:\s*\((G\d)\))?/g;
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const row = lines[i].match(rowPattern);
    if (!row) {
      if (blocks.length > 0) break;
      continue;
    }
    const startHour = Number(row[1]);
    const values = [...row[3].matchAll(valuePattern)]
      .map((v) => Number(v[1]))
      .filter((v) => Number.isFinite(v));
    values.slice(0, 3).forEach((kp, col) => {
      const c = columns[col];
      blocks.push({
        startUtc: new Date(Date.UTC(c.year, c.month, c.day, startHour)),
        kp,
      });
    });
  }
  return blocks;
}

const edmontonParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Edmonton",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  hourCycle: "h23",
});

function edmontonDayHour(date: Date): { dayKey: string; hour: number } {
  const parts = edmontonParts.formatToParts(date);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    dayKey: `${part("year")}-${part("month")}-${part("day")}`,
    hour: Number(part("hour")),
  };
}

function shiftDayKey(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays, 12));
  return `${shifted.getUTCFullYear()}-${shifted.getUTCMonth() + 1}-${shifted.getUTCDate()}`;
}

/** The night a forecast block belongs to, keyed by the Edmonton
 * date the evening falls on: blocks from 3 PM local belong to
 * that date's night, blocks before 9 AM local to the night that
 * started the previous evening. */
function nightKeyOf(block: KpForecastBlock): string {
  const { dayKey, hour } = edmontonDayHour(block.startUtc);
  if (hour >= 15) return dayKey;
  if (hour < 9) return shiftDayKey(dayKey, -1);
  return dayKey;
}

/**
 * The best aurora night on the horizon: tonight first, then
 * tomorrow night, each judged by its strongest forecast block.
 * Returns null when neither night reaches the notice threshold.
 */
export function auroraWatch(
  blocks: KpForecastBlock[],
  now: Date,
): { kp: number; when: "tonight" | "tomorrow night" } | null {
  const tonightKey = edmontonDayHour(now).dayKey;
  const tomorrowKey = shiftDayKey(tonightKey, 1);
  const maxFor = (key: string) =>
    blocks
      .filter((block) => nightKeyOf(block) === key)
      .reduce<number | null>(
        (max, block) => (max === null || block.kp > max ? block.kp : max),
        null,
      );
  const tonight = maxFor(tonightKey);
  if (tonight !== null && tonight >= AURORA_NOTICE_KP) {
    return { kp: tonight, when: "tonight" };
  }
  const tomorrow = maxFor(tomorrowKey);
  if (tomorrow !== null && tomorrow >= AURORA_NOTICE_KP) {
    return { kp: tomorrow, when: "tomorrow night" };
  }
  return null;
}

/** Decide the notice from already-fetched inputs (the fetcher
 * below is a thin wrapper). An active sky outranks a forecast. */
export function auroraNoticeFrom(
  currentKp: number | null,
  blocks: KpForecastBlock[],
  now: Date,
): AuroraNotice | null {
  if (currentKp !== null && currentKp >= AURORA_NOTICE_KP) {
    const gScale = gScaleForKp(currentKp);
    return {
      kind: "active",
      kp: currentKp,
      gScale,
      label: `Aurora active now · Kp ${formatKp(currentKp)}${gScale ? ` (${gScale})` : ""}`,
    };
  }
  const watch = auroraWatch(blocks, now);
  if (watch) {
    const gScale = gScaleForKp(watch.kp);
    return {
      kind: "watch",
      kp: watch.kp,
      gScale,
      label: `Aurora watch ${watch.when} · Kp ${formatKp(watch.kp)}${gScale ? ` (${gScale})` : ""}`,
    };
  }
  return null;
}

const KP_URL =
  "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json";
const FORECAST_URL = "https://services.swpc.noaa.gov/text/3-day-forecast.txt";

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`NOAA SWPC ${res.status}`);
  return res.json();
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`NOAA SWPC ${res.status}`);
  return res.text();
}

export async function getAuroraNotice(
  now: Date = new Date(),
): Promise<AuroraNotice | null> {
  try {
    const [kpPayload, forecastText] = await Promise.all([
      fetchJson(KP_URL).catch(() => null),
      fetchText(FORECAST_URL).catch(() => null),
    ]);
    const current = kpPayload ? parseKp(kpPayload) : null;
    const blocks =
      typeof forecastText === "string" ? parseKpForecast(forecastText) : [];
    return auroraNoticeFrom(current?.kp ?? null, blocks, now);
  } catch {
    return null;
  }
}
