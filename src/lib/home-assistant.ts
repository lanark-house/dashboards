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

interface HaState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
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

const CONDITION_LABELS: Record<string, string> = {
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

export async function getHomeData(): Promise<HomeData | null> {
  const baseUrl = process.env.HOME_ASSISTANT_URL;
  const token = process.env.HOME_ASSISTANT_TOKEN;
  if (!baseUrl || !token) return null;

  const tlsServername = process.env.HOME_ASSISTANT_TLS_SERVERNAME;
  const dispatcher = tlsServername ? getTlsAgent(tlsServername) : undefined;

  let states: HaState[];
  try {
    const response = await undiciFetch(`${baseUrl.replace(/\/$/, "")}/api/states`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
      ...(dispatcher ? { dispatcher } : {}),
    });
    if (!response.ok) {
      console.error(
        `home-assistant: request failed with status ${response.status}`,
      );
      return null;
    }
    states = (await response.json()) as HaState[];
  } catch (error) {
    console.error("home-assistant: request failed", error);
    return null;
  }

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
