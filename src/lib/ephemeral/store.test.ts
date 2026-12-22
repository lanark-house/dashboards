import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { EphemeralWidgetStore } from "./store";
import {
  parseEphemeralWidget,
  type EphemeralWidget,
} from "./widget";

const NOW = Date.parse("2026-12-21T12:00:00.000Z");
const FUTURE = "2026-12-21T13:00:00.000Z";
const PAST = "2026-12-21T11:00:00.000Z";

const metricInput = {
  id: "qe2-conditions",
  title: "QEII Conditions",
  size: "2x2",
  kind: "metric",
  payload: { label: "QEII at Balzac", value: "Icy", subtext: "Drive slow" },
  accent: "sky",
  expiresAt: FUTURE,
};

function mustParse(value: unknown, now: number = NOW): EphemeralWidget {
  const result = parseEphemeralWidget(value, now);
  if (!("widget" in result)) {
    throw new Error(`expected a widget, got errors: ${result.errors}`);
  }
  return result.widget;
}

function errorsOf(value: unknown, now: number = NOW): string[] {
  const result = parseEphemeralWidget(value, now);
  if (!("errors" in result)) throw new Error("expected parse errors");
  return result.errors;
}

describe("parseEphemeralWidget", () => {
  it("accepts a complete metric widget", () => {
    const widget = mustParse(metricInput);
    expect(widget).toMatchObject({
      id: "qe2-conditions",
      title: "QEII Conditions",
      size: "2x2",
      kind: "metric",
      accent: "sky",
      createdAt: "2026-12-21T12:00:00.000Z",
      expiresAt: FUTURE,
    });
    if (widget.kind === "metric") {
      expect(widget.payload).toEqual({
        label: "QEII at Balzac",
        value: "Icy",
        subtext: "Drive slow",
      });
    }
  });

  it("accepts the other three kinds and defaults the accent to frog", () => {
    const list = mustParse({
      id: "errands",
      title: "Errands",
      size: "2x1",
      kind: "list",
      payload: { items: ["Milk", "Eggs"] },
      expiresAt: FUTURE,
    });
    expect(list.accent).toBe("frog");
    expect(list.kind).toBe("list");

    const markdown = mustParse({
      id: "note",
      title: "Note",
      size: "3x2",
      kind: "markdown",
      payload: { text: "# Hello\n\nSome **news**." },
      expiresAt: FUTURE,
    });
    expect(markdown.kind).toBe("markdown");

    const image = mustParse({
      id: "cam",
      title: "Camera",
      size: "6x2",
      kind: "image",
      payload: { url: "https://511.alberta.ca/map/Cctv/184" },
      expiresAt: FUTURE,
    });
    expect(image.kind).toBe("image");
  });

  it("stringifies a numeric metric value", () => {
    const widget = mustParse({
      ...metricInput,
      payload: { label: "Temperature", value: -12 },
    });
    if (widget.kind === "metric") expect(widget.payload.value).toBe("-12");
  });

  it("rejects non-objects and missing identity fields", () => {
    expect(errorsOf(null)).toContain("body must be a JSON object");
    expect(errorsOf("widget")).toContain("body must be a JSON object");
    expect(errorsOf({ ...metricInput, id: "has spaces" }).join(" ")).toMatch(
      /id may contain only/,
    );
    expect(errorsOf({ ...metricInput, title: "" }).join(" ")).toMatch(
      /title must be a non-empty string/,
    );
  });

  it("rejects unknown size, kind, and accent with descriptive errors", () => {
    const errors = errorsOf({
      ...metricInput,
      size: "4x4",
      kind: "chart",
      accent: "neon",
    }).join(" ");
    expect(errors).toMatch(/size must be one of/);
    expect(errors).toMatch(/kind must be one of/);
    expect(errors).toMatch(/accent must be one of/);
  });

  it("rejects an expired or unparseable expiresAt", () => {
    expect(
      errorsOf({ ...metricInput, expiresAt: PAST }).join(" "),
    ).toMatch(/expiresAt must be in the future/);
    expect(
      errorsOf({ ...metricInput, expiresAt: "not a date" }).join(" "),
    ).toMatch(/expiresAt must be a valid date/);
    expect(errorsOf({ ...metricInput, expiresAt: undefined }).join(" ")).toMatch(
      /expiresAt is required/,
    );
  });

  it("rejects malformed payloads per kind", () => {
    expect(
      errorsOf({ ...metricInput, payload: { label: "x" } }).join(" "),
    ).toMatch(/payload\.value is required/);
    expect(
      errorsOf({
        ...metricInput,
        kind: "list",
        payload: { items: [] },
      }).join(" "),
    ).toMatch(/payload\.items is required/);
    expect(
      errorsOf({
        ...metricInput,
        kind: "list",
        payload: { items: ["ok", 42] },
      }).join(" "),
    ).toMatch(/payload\.items\[1\] must be a non-empty string/);
    expect(
      errorsOf({
        ...metricInput,
        kind: "markdown",
        payload: { text: "" },
      }).join(" "),
    ).toMatch(/text must be a non-empty string/);
  });

  it("rejects non-http(s) image URLs", () => {
    for (const url of ["ftp://example.com/cam.jpg", "not a url", "//x/y.jpg"]) {
      expect(
        errorsOf({
          ...metricInput,
          kind: "image",
          payload: { url },
        }).join(" "),
      ).toMatch(/payload\.url must be a valid http\(s\) URL/);
    }
  });
});

describe("EphemeralWidgetStore", () => {
  it("lists pushed widgets oldest first and replaces on re-push", async () => {
    const store = new EphemeralWidgetStore(null);
    const first = mustParse(metricInput);
    const second = mustParse(
      {
        ...metricInput,
        id: "errands",
        kind: "list",
        payload: { items: ["Milk"] },
      },
      NOW + 1000,
    );
    await store.push(second, NOW + 1000);
    await store.push(first, NOW);
    const listed = await store.list(NOW + 2000);
    expect(listed.map((w) => w.id)).toEqual(["qe2-conditions", "errands"]);

    const updated = mustParse({ ...metricInput, title: "QEII, updated" });
    await store.push(updated, NOW + 3000);
    const after = await store.list(NOW + 4000);
    expect(after).toHaveLength(2);
    expect(after[0].title).toBe("QEII, updated");
  });

  it("prunes expired widgets from every list", async () => {
    const store = new EphemeralWidgetStore(null);
    const widget = mustParse(metricInput);
    await store.push(widget, NOW);
    await expect(store.list(NOW + 1000)).resolves.toHaveLength(1);
    await expect(
      store.list(Date.parse(FUTURE) + 1000),
    ).resolves.toHaveLength(0);
  });

  it("removes by id and clears", async () => {
    const store = new EphemeralWidgetStore(null);
    await store.push(mustParse(metricInput), NOW);
    await expect(store.remove("qe2-conditions")).resolves.toBe(true);
    await expect(store.remove("qe2-conditions")).resolves.toBe(false);
    await store.push(mustParse(metricInput), NOW);
    await store.clear();
    await expect(store.list(NOW)).resolves.toEqual([]);
  });

  it("persists to disk and reloads, dropping expired widgets", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ephemeral-store-"));
    const file = join(dir, "widgets.json");
    try {
      const writer = new EphemeralWidgetStore(file);
      await writer.push(mustParse(metricInput), NOW);

      const reader = new EphemeralWidgetStore(file);
      const loaded = await reader.list(NOW + 1000);
      expect(loaded.map((w) => w.id)).toEqual(["qe2-conditions"]);
      await expect(
        reader.list(Date.parse(FUTURE) + 1000),
      ).resolves.toEqual([]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
