import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { WEATHER_THEMES } from "../theme/resolver";
import {
  heroArtworkIdFor,
  heroImageFor,
} from "../widgets/froggy-hero";
import { FROGGY_ARTWORK, artworkById } from "./catalog";

describe("FROGGY_ARTWORK", () => {
  it("contains only real image files, never generated SVG stand-ins", () => {
    for (const entry of FROGGY_ARTWORK) {
      expect(entry.src.startsWith("data:")).toBe(false);
      expect(entry.src.endsWith(".svg")).toBe(false);
      expect(entry.src.startsWith("/froggy/webp/")).toBe(true);
      expect(
        existsSync(
          join(process.cwd(), "public", entry.src.replace(/^\//, "")),
        ),
      ).toBe(true);
    }
  });

  it("has unique ids and unique sources", () => {
    const ids = FROGGY_ARTWORK.map((entry) => entry.id);
    const srcs = FROGGY_ARTWORK.map((entry) => entry.src);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(srcs).size).toBe(srcs.length);
  });

  it("resolves every entry by id", () => {
    for (const entry of FROGGY_ARTWORK) {
      expect(artworkById(entry.id)).toBe(entry);
    }
    expect(artworkById("no-such-artwork")).toBeUndefined();
  });
});

describe("hero artwork reservation", () => {
  it("names a catalog artwork for every weather theme", () => {
    for (const theme of WEATHER_THEMES) {
      const entry = artworkById(heroArtworkIdFor(theme));
      expect(entry).toBeDefined();
      expect(entry?.src).toBe(heroImageFor(theme));
    }
  });
});
