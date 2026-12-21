export interface PhotoEntry {
  id: string;
  title: string;
  series: string;
  /** Image URL or data URI. */
  src: string;
  credit?: string;
}

interface BotanicalSpec {
  id: string;
  title: string;
  series: string;
  background: string;
  sun: string;
  hill: string;
  stem: string;
  leaf: string;
}

function botanicalSvg(spec: BotanicalSpec): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">` +
    `<rect width="600" height="450" fill="${spec.background}"/>` +
    `<circle cx="430" cy="130" r="95" fill="${spec.sun}"/>` +
    `<circle cx="150" cy="320" r="120" fill="${spec.hill}"/>` +
    `<path d="M300 430 C 320 320, 360 240, 470 130" stroke="${spec.stem}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M352 268 C 390 250, 420 252, 448 236 C 420 276, 384 282, 352 268 Z" fill="${spec.leaf}"/>` +
    `<path d="M330 330 C 360 316, 386 318, 408 304 C 386 338, 356 344, 330 330 Z" fill="${spec.leaf}"/>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SPECS: BotanicalSpec[] = [
  {
    id: "botanical-morning-light",
    title: "Morning Light on Muted Botanical Leaves",
    series: "Botanical Series No. 4",
    background: "#F3EDE0",
    sun: "#E4B7A0",
    hill: "#C9CFC0",
    stem: "#2C3531",
    leaf: "#8EA483",
  },
  {
    id: "botanical-sage-stem",
    title: "Sage Stem Study",
    series: "Botanical Series No. 2",
    background: "#EDF0E6",
    sun: "#DCE3C8",
    hill: "#D8C9B4",
    stem: "#44503F",
    leaf: "#7A8B7B",
  },
  {
    id: "botanical-terracotta-bloom",
    title: "Terracotta Bloom at Dusk",
    series: "Botanical Series No. 7",
    background: "#F5E9DC",
    sun: "#C86D51",
    hill: "#CFC4AE",
    stem: "#4A3226",
    leaf: "#A3B18A",
  },
  {
    id: "botanical-lavender-study",
    title: "Lavender Field Study",
    series: "Botanical Series No. 5",
    background: "#ECE7F2",
    sun: "#C9B8DD",
    hill: "#CBD5C0",
    stem: "#3E3A4D",
    leaf: "#87986A",
  },
];

/**
 * The built-in photo catalog: generated botanical artworks in the
 * dashboard palette, so the photo frame always has something framed
 * to show even with no curated manifest configured.
 */
export const BUILTIN_PHOTOS: PhotoEntry[] = SPECS.map((spec) => ({
  id: spec.id,
  title: spec.title,
  series: spec.series,
  src: botanicalSvg(spec),
  credit: "Built-in botanical artwork",
}));

/** Validates an unknown manifest payload into photo entries. */
export function parsePhotoManifest(value: unknown): PhotoEntry[] | null {
  if (!Array.isArray(value)) return null;
  const entries: PhotoEntry[] = [];
  for (const item of value) {
    const record = item as Record<string, unknown>;
    if (
      typeof record?.id === "string" &&
      typeof record?.title === "string" &&
      typeof record?.src === "string"
    ) {
      entries.push({
        id: record.id,
        title: record.title,
        series: typeof record.series === "string" ? record.series : "",
        src: record.src,
        credit:
          typeof record.credit === "string" ? record.credit : undefined,
      });
    }
  }
  return entries.length > 0 ? entries : null;
}
