import { describe, expect, it } from "vitest";

import { resolveComposition } from "../composition/validate";
import { packMasonry } from "../masonry/pack";
import {
  ALERT_HEIGHT_UNITS,
  FILL_TOLERANCE_UNITS,
  FRAME_HEIGHT_UNITS,
} from "../masonry/types";
import { DEFAULT_COMPOSITION } from "./config";
import { footprintFor, getWidgetDefinition } from "./registry";

describe("DEFAULT_COMPOSITION against the widget registry", () => {
  it("references only registered widgets, each placed once", () => {
    const seen = new Set<string>();
    for (const item of DEFAULT_COMPOSITION) {
      expect(getWidgetDefinition(item.widgetId)).toBeDefined();
      expect(seen.has(item.widgetId)).toBe(false);
      seen.add(item.widgetId);
    }
  });

  it("uses only footprints each widget declares, at permitted heights", () => {
    for (const item of DEFAULT_COMPOSITION) {
      const definition = getWidgetDefinition(item.widgetId);
      const footprint = footprintFor(definition, item.colSpan);
      expect(footprint, `${item.widgetId} at ${item.colSpan} columns`).not.toBeNull();
      if (footprint && item.height !== undefined) {
        const min = footprint.minHeight ?? footprint.height;
        const max =
          definition.heightBehaviour === "absorber"
            ? Number.POSITIVE_INFINITY
            : (footprint.maxHeight ?? footprint.height);
        expect(item.height).toBeGreaterThanOrEqual(min);
        expect(item.height).toBeLessThanOrEqual(max);
      }
    }
  });

  it("packs to a complete fill with no overflow and no overlap", () => {
    const result = packMasonry(resolveComposition(DEFAULT_COMPOSITION), {
      flowHeight: FRAME_HEIGHT_UNITS,
      fillWidgetId: "photo-frame",
    });
    expect(result.overflowWidgetIds).toEqual([]);
    expect(result.complete).toBe(true);
    expect(result.maxShortfall).toBeLessThanOrEqual(FILL_TOLERANCE_UNITS);
    // The default arrangement fills the frame exactly with its own
    // widgets; the photo fill has nothing to rescue.
    expect(
      result.placements.filter((p) => p.key.startsWith("fill-")),
    ).toEqual([]);
    const placedIds = result.placements
      .filter((p) => !p.absorber)
      .map((p) => p.widgetId)
      .sort();
    expect(placedIds).toEqual(
      DEFAULT_COMPOSITION.map((item) => item.widgetId).sort(),
    );
    for (const placement of result.placements) {
      expect(placement.top + placement.height).toBeLessThanOrEqual(
        FRAME_HEIGHT_UNITS + FILL_TOLERANCE_UNITS,
      );
    }
  });

  it("keeps the fill complete under the alert band, trimming only the tail", () => {
    const result = packMasonry(resolveComposition(DEFAULT_COMPOSITION), {
      flowHeight: FRAME_HEIGHT_UNITS - ALERT_HEIGHT_UNITS,
      fillWidgetId: "photo-frame",
    });
    // The alert band consumes two units; the composition's tail
    // (the comics plate) is the designated casualty, as dynamic
    // overflow was under the lattice. The DevOps card slides up
    // into the vacated half of the bottom band.
    expect(result.overflowWidgetIds).toEqual(["iframe"]);
    expect(result.maxShortfall).toBeLessThanOrEqual(FILL_TOLERANCE_UNITS);
    for (const placement of result.placements) {
      expect(placement.top + placement.height).toBeLessThanOrEqual(
        FRAME_HEIGHT_UNITS - ALERT_HEIGHT_UNITS + FILL_TOLERANCE_UNITS,
      );
    }
  });
});
