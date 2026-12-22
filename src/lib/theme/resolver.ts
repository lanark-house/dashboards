export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];

export const WEATHER_THEMES = [
  "clear",
  "partly-cloudy",
  "overcast",
  "rain",
  "storm",
  "snow",
  "night",
] as const;
export type WeatherTheme = (typeof WEATHER_THEMES)[number];

export interface ResolveThemeInput {
  date: Date;
  weatherCondition?: string | null;
  isNight?: boolean;
}

export interface ThemeResolution {
  season: Season;
  weatherTheme: WeatherTheme;
  isDark: boolean;
}

export function isSeason(value: string | null | undefined): value is Season {
  return SEASONS.some((season) => season === value);
}

export function isWeatherTheme(
  value: string | null | undefined,
): value is WeatherTheme {
  return WEATHER_THEMES.some((theme) => theme === value);
}

export function seasonForDate(date: Date): Season {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

const CONDITION_THEMES: Record<string, WeatherTheme> = {
  sunny: "clear",
  clear: "clear",
  "clear night": "night",
  night: "night",
  partlycloudy: "partly-cloudy",
  "partly cloudy": "partly-cloudy",
  cloudy: "overcast",
  overcast: "overcast",
  fog: "overcast",
  rainy: "rain",
  rain: "rain",
  pouring: "rain",
  "pouring rain": "rain",
  snowy: "snow",
  snow: "snow",
  "snowy rainy": "snow",
  "wintry mix": "snow",
  hail: "storm",
  lightning: "storm",
  "lightning rainy": "storm",
  thunderstorms: "storm",
  exceptional: "storm",
  windy: "clear",
  "windy variant": "partly-cloudy",
};

function normalizeCondition(condition: string): string {
  return condition
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ");
}

export function weatherThemeForCondition(
  weatherCondition: string | null | undefined,
  isNight: boolean,
): WeatherTheme {
  if (weatherCondition) {
    const mapped = CONDITION_THEMES[normalizeCondition(weatherCondition)];
    if (mapped) {
      return mapped === "clear" && isNight ? "night" : mapped;
    }
  }
  return isNight ? "night" : "clear";
}

export function isDarkForTheme(
  weatherTheme: WeatherTheme,
  isNight: boolean,
): boolean {
  return isNight || weatherTheme === "night" || weatherTheme === "storm";
}

export function resolveTheme({
  date,
  weatherCondition,
  isNight = false,
}: ResolveThemeInput): ThemeResolution {
  const weatherTheme = weatherThemeForCondition(weatherCondition, isNight);
  return {
    season: seasonForDate(date),
    weatherTheme,
    isDark: isDarkForTheme(weatherTheme, isNight),
  };
}
