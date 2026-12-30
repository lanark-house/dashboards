// Server-side Home Assistant access. The base URL and a long-lived
// access token come from the environment (HOME_ASSISTANT_URL and
// HOME_ASSISTANT_TOKEN); no credential is committed. When
// HOME_ASSISTANT_TLS_SERVERNAME is set, the Home Assistant certificate
// is verified against that name instead of the base URL's host, for
// endpoints whose certificate carries a different identity than the
// address used to reach them; certificate verification itself stays
// on. When either credential variable is unset, or Home Assistant
// does not answer, getHomeData returns null and the API routes report
// the data as unavailable rather than inventing values.

// The fetch and the Agent both come from this undici package: a
// dispatcher built by one undici major cannot drive a fetch backed by
// another (the runtime's global fetch rejects it with
// UND_ERR_INVALID_ARG), so the pair is never split.
import { Agent, fetch as undiciFetch } from "undici";

import {
  FORECAST_HOLD_MS,
  FORECAST_RETRY_MS,
  FORECAST_TTL_MS,
  FRIGATE_TILES,
  MOTION_SENSORS,
  PHONE_BATTERY_LEVEL_ENTITY,
  PHONE_BATTERY_STATE_ENTITY,
} from "./grid/config";
import { readSun, type SunReading } from "./grid/day-mode";
import { createForecastCache } from "./grid/forecast-cache";
import { formatDayShort, formatTimePM } from "./grid/format";
import { phoneReading, type PhoneReading } from "./grid/phone";
import {
  createNotificationFeed,
  type NotificationReading,
} from "./grid/notifications";
import { getLiveStates, onLiveChange, type HaState } from "./ha-live";
import { processSingleton } from "./process-singleton";
import { parseAqhi, type AqhiData } from "./air-quality";
import { getAuroraNotice, type AuroraNotice } from "./northern-lights";
import { parseSunPosition, type SunPositionData } from "./sun-position";

let tlsAgent: { servername: string; agent: Agent } | undefined;

function getTlsAgent(servername: string): Agent {
  if (!tlsAgent || tlsAgent.servername !== servername) {
    tlsAgent = {
      servername,
      agent: new Agent({ connect: { servername } }),
    };
  }
  return tlsAgent.agent;
}

export interface HomeData {
  weather: {
    condition: string;
    conditionLabel: string;
    temperature: number | null;
    humidity: number | null;
    windSpeed: number | null;
    visibility: number | null;
  };
  climate: {
    name: string;
    current: number | null;
    target: number | null;
    mode: string;
    action: string | null;
  } | null;
  homeTemperature: number | null;
  lights: { on: number; total: number };
  covers: { open: number; total: number };
  presence: string;
  sunset: string | null;
}

export const CONDITION_LABELS: Record<string, string> = {
  "clear-night": "Clear Night",
  cloudy: "Cloudy",
  fog: "Fog",
  hail: "Hail",
  lightning: "Lightning",
  "lightning-rainy": "Thunderstorms",
  partlycloudy: "Partly Cloudy",
  pouring: "Pouring Rain",
  rainy: "Rain",
  snowy: "Snow",
  "snowy-rainy": "Wintry Mix",
  sunny: "Sunny",
  windy: "Windy",
  "windy-variant": "Windy",
  exceptional: "Exceptional",
};

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stateNumber(entity: HaState | undefined): number | null {
  if (!entity) return null;
  const parsed = Number.parseFloat(entity.state);
  return Number.isFinite(parsed) ? parsed : null;
}

/** The entity's trimmed state, or null when it holds no text. */
function stateString(entity: HaState | undefined): string | null {
  if (!entity) return null;
  const text = entity.state.trim();
  return text === "" || text === "unavailable" || text === "unknown"
    ? null
    : text;
}

/**
 * One authenticated request to Home Assistant, or null when the
 * credentials are unset or the request fails. Callers degrade to
 * their unavailable state on null; failures are logged here so a
 * broken feed is never silent.
 */
async function haFetch(
  path: string,
  init?: Parameters<typeof undiciFetch>[1],
): Promise<Awaited<ReturnType<typeof undiciFetch>> | null> {
  const baseUrl = process.env.HOME_ASSISTANT_URL;
  const token = process.env.HOME_ASSISTANT_TOKEN;
  if (!baseUrl || !token) return null;

  const tlsServername = process.env.HOME_ASSISTANT_TLS_SERVERNAME;
  const dispatcher = tlsServername ? getTlsAgent(tlsServername) : undefined;

  try {
    const response = await undiciFetch(
      `${baseUrl.replace(/\/$/, "")}${path}`,
      {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...(init?.headers as Record<string, string> | undefined),
        },
        signal: AbortSignal.timeout(8000),
        ...(dispatcher ? { dispatcher } : {}),
      },
    );
    if (!response.ok) {
      console.error(
        `home-assistant: request failed with status ${response.status}`,
      );
      return null;
    }
    return response;
  } catch (error) {
    console.error("home-assistant: request failed", error);
    return null;
  }
}

/** Every entity's state: the live picture while the websocket is
 * current, otherwise (at startup, or while it reconnects) over REST. */
async function fetchStates(): Promise<HaState[] | null> {
  const live = getLiveStates();
  if (live) return live;
  const response = await haFetch("/api/states");
  if (!response) return null;
  try {
    return (await response.json()) as HaState[];
  } catch (error) {
    console.error("home-assistant: unreadable states response", error);
    return null;
  }
}

export async function getHomeData(): Promise<HomeData | null> {
  const states = await fetchStates();
  if (!states) return null;

  const byId = new Map(states.map((entity) => [entity.entity_id, entity]));
  const inDomain = (domain: string) =>
    states.filter((entity) => entity.entity_id.startsWith(`${domain}.`));

  const weatherEntity = byId.get("weather.airdrie_forecast");
  const condition = weatherEntity?.state ?? "unknown";
  const weather: HomeData["weather"] = {
    condition,
    conditionLabel:
      CONDITION_LABELS[condition] ??
      condition.charAt(0).toUpperCase() + condition.slice(1),
    temperature: asNumber(weatherEntity?.attributes.temperature),
    humidity: asNumber(weatherEntity?.attributes.humidity),
    windSpeed: asNumber(weatherEntity?.attributes.wind_speed),
    visibility: asNumber(weatherEntity?.attributes.visibility),
  };

  const climateEntity = inDomain("climate")[0];
  const climate: HomeData["climate"] = climateEntity
    ? {
        name:
          (climateEntity.attributes.friendly_name as string) ?? "Thermostat",
        current: asNumber(climateEntity.attributes.current_temperature),
        target: asNumber(climateEntity.attributes.temperature),
        mode: climateEntity.state,
        action:
          typeof climateEntity.attributes.hvac_action === "string"
            ? climateEntity.attributes.hvac_action
            : null,
      }
    : null;

  const lights = inDomain("light");
  const covers = inDomain("cover");
  const person = byId.get("person.colton");
  const sun = byId.get("sun.sun");
  const nextSetting = sun?.attributes.next_setting;

  return {
    weather,
    climate,
    homeTemperature: stateNumber(byId.get("sensor.home_temperature")),
    lights: {
      on: lights.filter((entity) => entity.state === "on").length,
      total: lights.length,
    },
    covers: {
      open: covers.filter((entity) => entity.state === "open").length,
      total: covers.length,
    },
    presence: person?.state ?? "unknown",
    sunset:
      typeof nextSetting === "string"
        ? new Intl.DateTimeFormat("en-CA", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: "America/Edmonton",
          }).format(new Date(nextSetting))
        : null,
  };
}

/**
 * Canada's AQHI for Airdrie, from the Home Assistant sensor fed by
 * Environment Canada. Returns null when Home Assistant does not
 * answer or carries no AQHI sensor, so callers degrade rather than
 * invent a value.
 */
export async function getAqhiData(): Promise<AqhiData | null> {
  const states = await fetchStates();
  if (!states) return null;
  const entity = states.find(
    (candidate) =>
      candidate.entity_id.startsWith("sensor.") &&
      candidate.attributes.device_class === "aqi" &&
      candidate.entity_id.includes("aqhi"),
  );
  return parseAqhi(entity);
}

// ——— Information grid data ———
// A sibling read shaped for the fixed grid: everything the six
// rows render, from the same /api/states pull plus the weather
// forecast service, and the NOAA SWPC aurora read that rides on
// the weather card. Slots Home Assistant does not wire
// (calendars today) report as unconfigured rather than invented.

export interface ForecastStep {
  datetime: string;
  dayLabel: string;
  condition: string;
  conditionLabel: string;
  high: number | null;
  low: number | null;
}

export interface MotionReading {
  label: string;
  active: boolean;
  lastChanged: string | null;
}

export interface CameraReading {
  entityId: string;
  name: string;
  state: string;
  personActive: boolean;
  personLastChanged: string | null;
  motionActive: boolean;
  motionLastChanged: string | null;
}

export interface GridData {
  weather: HomeData["weather"] & { forecast: ForecastStep[] };
  climate: HomeData["climate"];
  homeTemperature: number | null;
  homeHumidity: number | null;
  garageTemperature: number | null;
  enclosureTemperature: number | null;
  lights: HomeData["lights"];
  covers: HomeData["covers"];
  calendarsConfigured: boolean;
  /** Null while the phone's battery sensors do not report. */
  phone: PhoneReading | null;
  sunset: string | null;
  /** Aurora notice for the weather card (NOAA SWPC), present only
   * when the sky is worth watching from Airdrie; null otherwise. */
  aurora: AuroraNotice | null;
  /** Drives the grid's day mode; night when sun.sun is not usable. */
  sun: SunReading;
  motion: MotionReading[];
  cameras: CameraReading[];
  /** Recent phone notifications, newest first. */
  notifications: NotificationReading[];
  /** The muse.ai channel's current message; null when it is empty. */
  museMessage: string | null;
  fetchedAt: string;
}

interface ForecastEntry {
  datetime: string;
  condition?: string;
  temperature?: number | null;
  templow?: number | null;
}

/** The daily forecast, or null when Home Assistant does not answer. */
async function fetchForecast(entityId: string): Promise<ForecastStep[] | null> {
  const response = await haFetch(
    "/api/services/weather/get_forecasts?return_response=true",
    {
      method: "POST",
      body: JSON.stringify({ entity_id: entityId, type: "daily" }),
    },
  );
  if (!response) return null;
  try {
    const payload = (await response.json()) as {
      service_response?: Record<string, { forecast?: ForecastEntry[] }>;
    };
    const entries = payload.service_response?.[entityId]?.forecast ?? [];
    return entries.slice(0, 4).map((entry) => {
      const condition = entry.condition ?? "unknown";
      return {
        datetime: entry.datetime,
        dayLabel: formatDayShort(entry.datetime),
        condition,
        conditionLabel:
          CONDITION_LABELS[condition] ??
          condition.charAt(0).toUpperCase() + condition.slice(1),
        high: asNumber(entry.temperature),
        low: asNumber(entry.templow),
      };
    });
  } catch {
    return null;
  }
}

const WEATHER_ENTITY = "weather.airdrie_forecast";
const SUN_ENTITY = "sun.sun";
const HOME_TEMPERATURE_ENTITY = "sensor.home_temperature";
const HOME_HUMIDITY_ENTITY = "sensor.home_humidity";
const GARAGE_TEMPERATURE_ENTITY = "sensor.garage_garage_habi_air_temperature";
/** The ESPHome ANAVI thermometer in the recess behind the Frame TV. */
const ENCLOSURE_TEMPERATURE_ENTITY = "sensor.front_entry_frame_enclosure_enclosure_temperature";
/** The companion app's Last Notification sensor on Colton's phone. */
const LAST_NOTIFICATION_ENTITY = "sensor.pixel_6_pro_last_notification";
/** The muse.ai channel: a single message slot, read and never written. */
const MUSE_MESSAGE_ENTITY = "input_text.muse_ai";

/** The entities and whole domains getGridData reads. */
const GRID_ENTITIES = new Set([
  WEATHER_ENTITY,
  PHONE_BATTERY_LEVEL_ENTITY,
  PHONE_BATTERY_STATE_ENTITY,
  SUN_ENTITY,
  HOME_TEMPERATURE_ENTITY,
  HOME_HUMIDITY_ENTITY,
  GARAGE_TEMPERATURE_ENTITY,
  ENCLOSURE_TEMPERATURE_ENTITY,
  LAST_NOTIFICATION_ENTITY,
  MUSE_MESSAGE_ENTITY,
  ...MOTION_SENSORS.map((sensor) => sensor.entityId),
  ...FRIGATE_TILES.flatMap((tile) => [
    tile.entityId,
    tile.personEntity,
    tile.motionEntity,
  ]),
]);
const GRID_DOMAINS = new Set(["climate", "light", "cover", "calendar"]);

/** Whether a change to this entity can change the grid. */
export function isGridEntity(entityId: string): boolean {
  return GRID_ENTITIES.has(entityId) || GRID_DOMAINS.has(entityId.split(".")[0]);
}

const forecastState = () =>
  processSingleton("forecast", () => {
    const listeners = new Set<() => void>();
    const cache = createForecastCache({
      load: () => fetchForecast(WEATHER_ENTITY),
      onRefresh: () => {
        for (const listener of listeners) listener();
      },
      ttlMs: FORECAST_TTL_MS,
      holdMs: FORECAST_HOLD_MS,
      retryMs: FORECAST_RETRY_MS,
    });
    // The weather entity updates when its integration does, which is
    // when a new forecast exists.
    onLiveChange((entityIds) => {
      if (entityIds.includes(WEATHER_ENTITY)) cache.invalidate();
    });
    return { cache, listeners };
  });

/** Calls back when a newer forecast has replaced the one in use. */
export function onForecastRefresh(listener: () => void): () => void {
  const { listeners } = forecastState();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const notificationFeed = () =>
  processSingleton("notifications", () =>
    createNotificationFeed({
      entityId: LAST_NOTIFICATION_ENTITY,
      onChange: onLiveChange,
      states: getLiveStates,
    }),
  );

export async function getGridData(): Promise<GridData | null> {
  // Watching starts before the first read, so nothing the live
  // connection reports goes uncaptured.
  const notifications = notificationFeed();
  const states = await fetchStates();
  if (!states) return null;

  const byId = new Map(states.map((entity) => [entity.entity_id, entity]));
  const inDomain = (domain: string) =>
    states.filter((entity) => entity.entity_id.startsWith(`${domain}.`));

  const weatherEntity = byId.get(WEATHER_ENTITY);
  const condition = weatherEntity?.state ?? "unknown";
  // The aurora read runs alongside the forecast fetch; NOAA being
  // down must never hold up or sink the grid, so it resolves to
  // null on any failure.
  const auroraPromise = getAuroraNotice().catch(() => null);
  const forecast = weatherEntity
    ? ((await forecastState().cache.get()) ?? [])
    : [];

  const climateEntity = inDomain("climate")[0];
  const lights = inDomain("light");
  const covers = inDomain("cover");
  const sun = byId.get(SUN_ENTITY);
  const nextSetting = sun?.attributes.next_setting;

  const motion: MotionReading[] = [];
  for (const sensor of MOTION_SENSORS) {
    const entity = byId.get(sensor.entityId);
    if (!entity) continue;
    motion.push({
      label: sensor.label,
      active: entity.state === "on",
      lastChanged: entity.last_changed ?? null,
    });
  }

  const cameras: CameraReading[] = FRIGATE_TILES.map((tile) => {
    const camera = byId.get(tile.entityId);
    const personSensor = byId.get(tile.personEntity);
    const motionSensor = byId.get(tile.motionEntity);
    return {
      entityId: tile.entityId,
      name:
        (camera?.attributes.friendly_name as string) ??
        tile.entityId.replace(/^camera\./, ""),
      state: camera?.state ?? "unavailable",
      personActive: personSensor?.state === "on",
      personLastChanged: personSensor?.last_changed ?? null,
      motionActive: motionSensor?.state === "on",
      motionLastChanged: motionSensor?.last_changed ?? null,
    };
  });

  return {
    weather: {
      condition,
      conditionLabel:
        CONDITION_LABELS[condition] ??
        condition.charAt(0).toUpperCase() + condition.slice(1),
      temperature: asNumber(weatherEntity?.attributes.temperature),
      humidity: asNumber(weatherEntity?.attributes.humidity),
      windSpeed: asNumber(weatherEntity?.attributes.wind_speed),
      visibility: asNumber(weatherEntity?.attributes.visibility),
      forecast,
    },
    climate: climateEntity
      ? {
          name:
            (climateEntity.attributes.friendly_name as string) ??
            "Thermostat",
          current: asNumber(climateEntity.attributes.current_temperature),
          target: asNumber(climateEntity.attributes.temperature),
          mode: climateEntity.state,
          action:
            typeof climateEntity.attributes.hvac_action === "string"
              ? climateEntity.attributes.hvac_action
              : null,
        }
      : null,
    homeTemperature: stateNumber(byId.get(HOME_TEMPERATURE_ENTITY)),
    homeHumidity: stateNumber(byId.get(HOME_HUMIDITY_ENTITY)),
    garageTemperature: stateNumber(byId.get(GARAGE_TEMPERATURE_ENTITY)),
    enclosureTemperature: stateNumber(byId.get(ENCLOSURE_TEMPERATURE_ENTITY)),
    lights: {
      on: lights.filter((entity) => entity.state === "on").length,
      total: lights.length,
    },
    covers: {
      open: covers.filter((entity) => entity.state === "open").length,
      total: covers.length,
    },
    calendarsConfigured: inDomain("calendar").length > 0,
    phone: phoneReading(
      byId.get(PHONE_BATTERY_LEVEL_ENTITY),
      byId.get(PHONE_BATTERY_STATE_ENTITY),
    ),
    sunset:
      typeof nextSetting === "string" ? formatTimePM(nextSetting) : null,
    aurora: await auroraPromise,
    sun: readSun(sun),
    motion,
    cameras,
    notifications: notifications.readings(),
    museMessage: stateString(byId.get(MUSE_MESSAGE_ENTITY)),
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Sun position for the sun-position widget, from the sun.sun
 * entity in the same /api/states pull. Null when Home Assistant
 * is unconfigured or does not answer, or when it reports no
 * usable sun.sun.
 */
export async function getSunPositionData(): Promise<SunPositionData | null> {
  const states = await fetchStates();
  if (!states) return null;
  return parseSunPosition(states);
}

/**
 * A Frigate camera still, proxied so the Home Assistant token
 * never reaches the browser. Null when the camera does not answer.
 */
export async function fetchCameraStill(
  entityId: string,
): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const response = await haFetch(`/api/camera_proxy/${entityId}`);
  if (!response) return null;
  return {
    body: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") ?? "image/jpeg",
  };
}
