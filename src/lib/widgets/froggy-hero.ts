import type { Season, WeatherTheme } from "../theme/resolver";

export const FROGGY_HERO_IMAGES: Record<WeatherTheme, string> = {
  clear: "/froggy/webp/hero-sunrise-chronos.webp",
  "partly-cloudy": "/froggy/webp/hero-wind.webp",
  overcast: "/froggy/webp/hero-fog.webp",
  rain: "/froggy/webp/hero-rain-flat.webp",
  snow: "/froggy/webp/hero-snow-flat.webp",
  storm: "/froggy/webp/hero-thunderstorm-flat.webp",
  night: "/froggy/webp/hero-night-flat.webp",
};

export function heroImageFor(weatherTheme: WeatherTheme): string {
  return FROGGY_HERO_IMAGES[weatherTheme];
}

/** The artwork-catalog id of each theme's hero image. The artwork
 * assignment holds this id out of every other slot's pool while the
 * hero plate is on screen, so the hero's plate never repeats in a
 * photo frame or the gallery. */
export const FROGGY_HERO_ARTWORK_IDS: Record<WeatherTheme, string> = {
  clear: "froggy-sunrise-chronos",
  "partly-cloudy": "froggy-wind",
  overcast: "froggy-fog",
  rain: "froggy-rain-flat",
  snow: "froggy-snow-flat",
  storm: "froggy-thunderstorm-flat",
  night: "froggy-night-flat",
};

export function heroArtworkIdFor(weatherTheme: WeatherTheme): string {
  return FROGGY_HERO_ARTWORK_IDS[weatherTheme];
}

const CAPTIONS: Record<WeatherTheme, Partial<Record<Season, string>>> = {
  clear: {
    spring: "Bright blossoms by the pond",
    summer: "Warm sunshine over the pond",
    autumn: "Golden light over the pond",
    winter: "Crisp sunshine over the pond",
  },
  "partly-cloudy": { spring: "Clouds drifting over the pond" },
  overcast: { spring: "Grey skies, calm pond below" },
  rain: {
    spring: "Soft spring rain falling",
    summer: "Rain pattering on the pond",
    autumn: "Rain pattering on the pond",
    winter: "Cold rain on the pond",
  },
  snow: { winter: "Snow settling on the pond" },
  storm: { summer: "Storm rolling over the pond" },
  night: { summer: "Stars twinkling over the pond" },
};

const FALLBACK_CAPTIONS: Record<WeatherTheme, string> = {
  clear: "Warm sunshine over the pond",
  "partly-cloudy": "Clouds drifting over the pond",
  overcast: "Grey skies, calm pond below",
  rain: "Rain pattering on the pond",
  snow: "Snow settling on the pond",
  storm: "Storm rolling over the pond",
  night: "Stars twinkling over the pond",
};

export function captionFor(weatherTheme: WeatherTheme, season: Season): string {
  return CAPTIONS[weatherTheme][season] ?? FALLBACK_CAPTIONS[weatherTheme];
}

export function conciseCaption(summary: string, fallback: string): string {
  const words = summary.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 1 && words.length < 8) return words.join(" ");
  return fallback;
}

export const FROGGY_PROP_LABELS: Record<WeatherTheme, string> = {
  clear: "Sunglasses on",
  "partly-cloudy": "Feeling the breeze",
  overcast: "Watching the mist",
  rain: "Umbrella up",
  snow: "Scarf and toque on",
  storm: "Sheltering under leaves",
  night: "Lantern lit",
};

export function isDegradedWeather(
  temp: number | null,
  condition: string,
  degraded?: boolean,
): boolean {
  if (degraded) return true;
  if (temp !== null) return false;
  const lowered = condition.trim().toLowerCase();
  return ["", "loading", "unavailable", "unknown", "offline"].includes(lowered);
}

export function postureLabel(presence: string | null | undefined): "Home" | "Away" {
  return presence === "home" ? "Home" : "Away";
}
