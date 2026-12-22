import { describe, expect, it } from "vitest";

import { resolveComposition } from "../composition/validate";
import { packMasonry, packWithDisplacement } from "../masonry/pack";
import { FRAME_HEIGHT_UNITS, type MasonryPlacement } from "../masonry/types";
import { DEFAULT_COMPOSITION } from "../widgets/config";
import { parseEphemeralWidget, toResolvedItem } from "./widget";

const NOW = Date.parse("2026-12-20T12:00:00Z");

function camWidget() {
  const result = parseEphemeralWidget(
    {
      id: "doorbell-cam",
      kind: "image",
      title: "Front Door",
      size: "6x2",
      payload: { url: "https://example.com/cam.jpg", alt: "Front door camera" },
      expiresAt: "2026-12-20T13:00:00Z",
    },
    NOW,
  );
  if (!("widget" in result)) throw new Error(result.errors.join("; "));
  return result.widget;
}

function expectNoOverlaps(placements: MasonryPlacement[]) {
  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      const a = placements[i];
      const b = placements[j];
      const colsOverlap =
        a.col < b.col + b.colSpan && b.col < a.col + a.colSpan;
      const rowsOverlap =
        a.top < b.top + b.height && b.top < a.top + a.height;
      expect(colsOverlap && rowsOverlap, `${a.key} overlaps ${b.key}`).toBe(
        false,
      );
    }
  }
}

describe("ephemeral widgets in the masonry composition", () => {
  it("places an ephemeral widget on the composition's fill tail", () => {
    const cam = camWidget();
    const resolved = resolveComposition(DEFAULT_COMPOSITION);
    const result = packWithDisplacement(
      [...resolved, toResolvedItem(cam)],
      new Set(["ephemeral-doorbell-cam"]),
      { fillWidgetId: "photo-frame" },
    );

    const placement = result.placements.find(
      (p) => p.widgetId === "ephemeral-doorbell-cam",
    );
    expect(placement).toBeDefined();
    expect(placement).toMatchObject({ col: 1, colSpan: 6, height: 2 });
    // The 6-wide camera lands on the frame's photo-fill tail: the
    // fill absorbers yield their space, so no composition widget
    // is displaced. (Engine-level displacement of a real tail item
    // is covered in the masonry pack tests.)
    expect(result.displacedWidgetIds).toEqual([]);
    expect(result.overflowWidgetIds).toEqual([]);
    expect(result.complete).toBe(true);
    expectNoOverlaps(result.placements);
    for (const p of result.placements) {
      expect(p.top + p.height).toBeLessThanOrEqual(FRAME_HEIGHT_UNITS + 0.1);
    }
  });

  it("reclaims the ephemeral widget's space for the composition after expiry", () => {
    // After expiry the widget drops out of every read, so the page
    // packs the plain composition again: the iframe plate is back
    // and the fill is complete without the camera.
    const result = packMasonry(resolveComposition(DEFAULT_COMPOSITION), {
      fillWidgetId: "photo-frame",
    });
    expect(
      result.placements.find((p) => p.widgetId === "iframe"),
    ).toBeDefined();
    expect(
      result.placements.find((p) => p.widgetId.startsWith("ephemeral-")),
    ).toBeUndefined();
    expect(result.complete).toBe(true);
    expectNoOverlaps(result.placements);
  });
});
