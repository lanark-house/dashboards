import type { PhotoEntry } from "../photos/catalog";

/**
 * The Froggy artwork catalog: the real generated artwork the
 * dashboard owns, as normalized WebP plates under /froggy/webp/.
 * These are the only built-in "photographs" the frame may show —
 * artwork slots draw from this catalog (or from a curated manifest
 * served by /api/photos), never from generated stand-ins.
 */
export const FROGGY_ARTWORK: PhotoEntry[] = [
  {
    id: "froggy-sunrise-chronos",
    title: "Sunrise over the Pond, with Chronos",
    series: "Froggy Series",
    src: "/froggy/webp/hero-sunrise-chronos.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-wind",
    title: "Wind over the Pond",
    series: "Froggy Series",
    src: "/froggy/webp/hero-wind.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-fog",
    title: "Fog on the Pond",
    series: "Froggy Series",
    src: "/froggy/webp/hero-fog.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-rain-flat",
    title: "Rain on the Pond",
    series: "Froggy Series",
    src: "/froggy/webp/hero-rain-flat.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-snow-flat",
    title: "Snow on the Pond",
    series: "Froggy Series",
    src: "/froggy/webp/hero-snow-flat.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-thunderstorm-flat",
    title: "Thunderstorm over the Pond",
    series: "Froggy Series",
    src: "/froggy/webp/hero-thunderstorm-flat.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-night-flat",
    title: "Night over the Pond",
    series: "Froggy Series",
    src: "/froggy/webp/hero-night-flat.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-snow-watercolour",
    title: "Snow on the Pond",
    series: "Froggy Watercolour Series",
    src: "/froggy/webp/hero-snow-watercolor.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-rain-watercolour",
    title: "Rain on the Pond",
    series: "Froggy Watercolour Series",
    src: "/froggy/webp/hero-rain-watercolor.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-night-watercolour",
    title: "Night over the Pond",
    series: "Froggy Watercolour Series",
    src: "/froggy/webp/hero-night-watercolor.webp",
    credit: "Froggy artwork set",
  },
  {
    id: "froggy-thunderstorm-watercolour",
    title: "Thunderstorm over the Pond",
    series: "Froggy Watercolour Series",
    src: "/froggy/webp/hero-thunderstorm-watercolor.webp",
    credit: "Froggy artwork set",
  },
];

const BY_ID = new Map(FROGGY_ARTWORK.map((entry) => [entry.id, entry]));

export function artworkById(id: string): PhotoEntry | undefined {
  return BY_ID.get(id);
}
