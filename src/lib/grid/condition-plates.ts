/** The Froggy plate per Home Assistant weather condition: real
 * plates from the Froggy set, rendered at badge size on the weather
 * card and its forecast tiles — never as full art plates. */
const CONDITION_PLATES: Record<string, string> = {
  snowy: "/froggy/webp/hero-snow-flat.webp",
  "snowy-rainy": "/froggy/webp/hero-snow-flat.webp",
  rainy: "/froggy/webp/hero-rain-watercolor.webp",
  pouring: "/froggy/webp/hero-rain-watercolor.webp",
  fog: "/froggy/webp/hero-fog.webp",
  windy: "/froggy/webp/hero-wind.webp",
  "windy-variant": "/froggy/webp/hero-wind.webp",
  "clear-night": "/froggy/webp/hero-night-watercolor.webp",
  lightning: "/froggy/webp/hero-thunderstorm-watercolor.webp",
  "lightning-rainy": "/froggy/webp/hero-thunderstorm-watercolor.webp",
  hail: "/froggy/webp/hero-thunderstorm-watercolor.webp",
  sunny: "/froggy/webp/icon-sunny-chronos.webp",
  partlycloudy: "/froggy/webp/icon-partly-cloudy.webp",
};

const FALLBACK_PLATE = "/froggy/webp/icon-sleepy-frog.webp";

/** The plate for a condition; one without artwork of its own rests
 * on the sleepy frog. */
export function conditionPlate(condition: string): string {
  return CONDITION_PLATES[condition] ?? FALLBACK_PLATE;
}
