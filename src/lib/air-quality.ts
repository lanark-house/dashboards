// Server-side air quality for Airdrie, from the Open-Meteo Air
// Quality API (CAMS model, no key required). When the API does not
// answer, getAirQuality returns null and callers degrade rather
// than inventing values.

export interface AirQualityData {
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  category: string;
  observedAt: string;
  location: string;
}

export type AqiCategory =
  | "Good"
  | "Moderate"
  | "Unhealthy for sensitive groups"
  | "Unhealthy"
  | "Very unhealthy"
  | "Hazardous"
  | "Unavailable";

export function aqiCategory(aqi: number | null): AqiCategory {
  if (aqi === null || !Number.isFinite(aqi) || aqi < 0) return "Unavailable";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for sensitive groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very unhealthy";
  return "Hazardous";
}

interface OpenMeteoAirQuality {
  hourly?: {
    time?: string[];
    us_aqi?: (number | null)[];
    pm2_5?: (number | null)[];
    pm10?: (number | null)[];
  };
}

/** Pick the hourly entry closest to (but not after) `now`, falling
 * back to the first entry. Returns null when there is no usable data. */
export function parseAirQuality(
  payload: unknown,
  now: Date = new Date(),
): AirQualityData | null {
  if (!payload || typeof payload !== "object") return null;
  const hourly = (payload as OpenMeteoAirQuality).hourly;
  if (!hourly?.time?.length || !hourly.us_aqi?.length) return null;
  let idx = 0;
  for (let i = 0; i < hourly.time.length; i++) {
    const t = new Date(hourly.time[i]);
    if (Number.isFinite(t.getTime()) && t.getTime() <= now.getTime()) idx = i;
    else if (t.getTime() > now.getTime()) break;
  }
  const usAqi = hourly.us_aqi[idx] ?? null;
  if (usAqi === null) return null;
  return {
    usAqi,
    pm25: hourly.pm2_5?.[idx] ?? null,
    pm10: hourly.pm10?.[idx] ?? null,
    category: aqiCategory(usAqi),
    observedAt: hourly.time[idx],
    location: "Airdrie",
  };
}

// Canada's Air Quality Health Index (AQHI), read from Home
// Assistant's Airdrie AQHI sensor (data provided by Environment
// Canada). The AQHI runs 1–10+ on health-risk bands, a different
// scale from the US AQI's 0–500 concentration bands; the widget
// shows both so the two can be compared at a glance.

export interface AqhiData {
  value: number;
  risk: string;
  location: string;
  observedAt: string | null;
}

export type AqhiRisk =
  | "Low risk"
  | "Moderate risk"
  | "High risk"
  | "Very high risk"
  | "Unavailable";

export function aqhiRisk(value: number | null): AqhiRisk {
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return "Unavailable";
  }
  if (value <= 3) return "Low risk";
  if (value <= 6) return "Moderate risk";
  if (value <= 9) return "High risk";
  return "Very high risk";
}

export interface AqhiEntityLike {
  state: string;
  attributes?: Record<string, unknown>;
  last_changed?: string;
}

/** Parse one Home Assistant AQHI sensor state. Returns null when
 * the entity is missing or its state is not a usable number
 * (unavailable, unknown, non-numeric). */
export function parseAqhi(
  entity: AqhiEntityLike | null | undefined,
): AqhiData | null {
  if (!entity) return null;
  const value = Number.parseFloat(entity.state);
  if (!Number.isFinite(value) || value <= 0) return null;
  const location =
    typeof entity.attributes?.location === "string" &&
    entity.attributes.location
      ? entity.attributes.location
      : "Airdrie";
  return {
    value,
    risk: aqhiRisk(value),
    location,
    observedAt: entity.last_changed ?? null,
  };
}

const AIR_QUALITY_URL =
  "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=51.2917&longitude=-114.0144&hourly=us_aqi,pm2_5,pm10&forecast_days=1&timezone=America%2FEdmonton";

export async function getAirQuality(): Promise<AirQualityData | null> {
  try {
    const res = await fetch(AIR_QUALITY_URL, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return parseAirQuality(await res.json());
  } catch {
    return null;
  }
}
