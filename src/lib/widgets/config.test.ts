import { describe, expect, it } from "vitest";

import { solveLayout } from "../grid/layout-engine";
import { DEFAULT_LAYOUT } from "./config";
import { getWidgetDefinition } from "./registry";

describe("DEFAULT_LAYOUT against the widget registry", () => {
  it("references only registered widgets, in their registered zones", () => {
    for (const spec of DEFAULT_LAYOUT.staticWidgets) {
      expect(getWidgetDefinition(spec.widgetId).zone).toBe("static");
    }
    for (const spec of DEFAULT_LAYOUT.dynamicWidgets) {
      expect(getWidgetDefinition(spec.widgetId).zone).toBe("dynamic");
    }
  });

  it("uses only footprints each widget allows", () => {
    const specs = [
      ...DEFAULT_LAYOUT.staticWidgets,
      ...DEFAULT_LAYOUT.dynamicWidgets,
    ];
    for (const spec of specs) {
      const { allowedSizes } = getWidgetDefinition(spec.widgetId);
      expect(
        allowedSizes.some(
          (s) => s.colSpan === spec.colSpan && s.rowSpan === spec.rowSpan,
        ),
        `${spec.widgetId} at ${spec.colSpan}x${spec.rowSpan}`,
      ).toBe(true);
    }
  });

  it("solves cleanly with and without an urgent alert", () => {
    for (const hasUrgentAlert of [false, true]) {
      const result = solveLayout({ ...DEFAULT_LAYOUT, hasUrgentAlert });
      const placedIds = result.placements
        .filter((p) => p.zone !== "alert")
        .map((p) => p.widgetId)
        .sort();
      const configuredIds = [
        ...DEFAULT_LAYOUT.staticWidgets,
        ...DEFAULT_LAYOUT.dynamicWidgets,
      ]
        .map((s) => s.widgetId)
        .sort();
      expect(placedIds).toEqual(configuredIds);
      expect(result.overflowWidgetIds).toEqual([]);
    }
  });
});
