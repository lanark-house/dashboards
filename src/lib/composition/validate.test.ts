import { describe, expect, it } from "vitest";

import { DEFAULT_COMPOSITION } from "../widgets/config";
import { validateComposition } from "./validate";

describe("validateComposition (the swap gate)", () => {
  it("accepts the default composition", () => {
    expect(validateComposition(DEFAULT_COMPOSITION)).toEqual([]);
  });

  it("accepts a swap that removes the hero and widens the comic plate", () => {
    const swapped = DEFAULT_COMPOSITION.filter(
      (item) => item.widgetId !== "hero-art",
    ).map((item) =>
      item.widgetId === "comic-art"
        ? { widgetId: "comic-art", colSpan: 6 }
        : item,
    );
    expect(validateComposition(swapped)).toEqual([]);
  });

  it("accepts a swap that drops a widget entirely (fill absorbs the space)", () => {
    const swapped = DEFAULT_COMPOSITION.filter(
      (item) => item.widgetId !== "finances",
    );
    expect(validateComposition(swapped)).toEqual([]);
  });

  it("rejects a composition whose widgets cannot fit the frame", () => {
    const overfull = [
      { widgetId: "hero-art", colSpan: 6 },
      { widgetId: "art-carousel", colSpan: 6 },
      { widgetId: "notes-music", colSpan: 6 },
      { widgetId: "comic-art", colSpan: 6 },
      { widgetId: "home-telemetry", colSpan: 3 },
      { widgetId: "finances", colSpan: 3 },
      { widgetId: "weather", colSpan: 6 },
      { widgetId: "life-work-status", colSpan: 6 },
      { widgetId: "clock", colSpan: 6 },
    ];
    const errors = validateComposition(overfull);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.join(" ")).toContain("does not fit");
  });

  it("rejects an unknown widget with a descriptive error", () => {
    const errors = validateComposition([
      { widgetId: "hologram", colSpan: 6 },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("hologram");
    expect(errors[0]).toContain("not in the widget registry");
  });

  it("rejects a column span the widget does not declare", () => {
    const errors = validateComposition([
      { widgetId: "weather", colSpan: 4 },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("no 4-column footprint");
  });

  it("rejects a height outside the footprint's permitted range", () => {
    const errors = validateComposition([
      { widgetId: "hero-art", colSpan: 6, height: 5 },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("permits heights");
  });

  it("rejects placing the same widget twice", () => {
    const errors = validateComposition([
      { widgetId: "clock", colSpan: 2 },
      { widgetId: "clock", colSpan: 6 },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("more than once");
  });

  it("rejects the ephemeral template as a composition item", () => {
    const errors = validateComposition([
      { widgetId: "ephemeral-agent", colSpan: 6 },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("cannot be placed");
  });

  it("accepts an iframe item whose props carry an https page", () => {
    // Widening the comics plate to full width takes the whole
    // bottom band, so the trailing status card leaves the swap.
    const swapped = DEFAULT_COMPOSITION.filter(
      (item) => item.widgetId !== "life-work-status",
    ).map((item) =>
      item.widgetId === "iframe"
        ? {
            widgetId: "iframe",
            colSpan: 6,
            props: { src: "https://example.com/", title: "Example" },
          }
        : item,
    );
    expect(validateComposition(swapped)).toEqual([]);
  });

  it("rejects an iframe item with a plain-http page", () => {
    const errors = validateComposition([
      {
        widgetId: "iframe",
        colSpan: 3,
        props: { src: "http://m.xkcd.com/", title: "xkcd" },
      },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("https URL");
  });

  it("rejects an iframe item with no props", () => {
    const errors = validateComposition([{ widgetId: "iframe", colSpan: 3 }]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("requires props");
  });

  it("rejects non-object item props", () => {
    const errors = validateComposition([
      { widgetId: "weather", colSpan: 2, props: "soon" },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("props must be an object");
  });

  it("rejects a non-array body", () => {
    expect(validateComposition({ items: [] })).toEqual([
      "composition must be an array of items",
    ]);
    expect(validateComposition(undefined)).toEqual([
      "composition must be an array of items",
    ]);
  });
});
