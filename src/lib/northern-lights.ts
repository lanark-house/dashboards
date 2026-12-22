// Server-side northern lights conditions from NOAA SWPC (no key
// required): the planetary K-index, solar wind speed, and the Bz
// component of the interplanetary magnetic field. When NOAA does
// not answer, getNorthernLights returns null and callers degrade
// rather than inventing values.

export interface NorthernLightsData {
  kp: number;
  outlook: string;
  /** NOAA geomagnetic storm scale ("G1".."G5"), or null below Kp 5. */
  gScale: string | null;
  windSpeedKms: number | null;
  bzNt: number | null;
  observedAt: string;
  location: string;
}

/** What a Kp value means for watching from Airdrie: at Airdrie's
 * geomagnetic latitude the aurora is typically a northern-horizon
 * glow around Kp 3–4 and overhead during a G-scale storm (Kp ≥ 5). */
export function airdrieOutlook(kp: number | null): string {
  if (kp === null || !Number.isFinite(kp) || kp < 0) return "Unavailable";
  if (kp < 3) return "Unlikely from Airdrie";
  if (kp < 4) return "Possible low in the north";
  if (kp < 5) return "Likely if skies are clear";
  return "Storm — likely overhead";
}

export function gScaleForKp(kp: number | null): string | null {
  if (kp === null || !Number.isFinite(kp) || kp < 5) return null;
  if (kp < 6) return "G1";
  if (kp < 7) return "G2";
  if (kp < 8) return "G3";
  if (kp < 9) return "G4";
  return "G5";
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

function parseSummaryNumber(payload: unknown, key: string): number | null {
  if (!Array.isArray(payload) || payload.length === 0) return null;
  const first = payload[0] as Record<string, unknown>;
  const value = Number(first?.[key]);
  return Number.isFinite(value) ? value : null;
}

export function parseWindSpeed(payload: unknown): number | null {
  return parseSummaryNumber(payload, "proton_speed");
}

export function parseBz(payload: unknown): number | null {
  return parseSummaryNumber(payload, "bz_gsm");
}

const KP_URL =
  "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json";
const WIND_URL =
  "https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json";
const BZ_URL =
  "https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json";

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`NOAA SWPC ${res.status}`);
  return res.json();
}

export async function getNorthernLights(): Promise<NorthernLightsData | null> {
  try {
    const [kpPayload, windPayload, bzPayload] = await Promise.all([
      fetchJson(KP_URL),
      fetchJson(WIND_URL).catch(() => null),
      fetchJson(BZ_URL).catch(() => null),
    ]);
    const latest = parseKp(kpPayload);
    if (!latest) return null;
    return {
      kp: latest.kp,
      outlook: airdrieOutlook(latest.kp),
      gScale: gScaleForKp(latest.kp),
      windSpeedKms: parseWindSpeed(windPayload),
      bzNt: parseBz(bzPayload),
      observedAt: latest.observedAt,
      location: "Airdrie",
    };
  } catch {
    return null;
  }
}
