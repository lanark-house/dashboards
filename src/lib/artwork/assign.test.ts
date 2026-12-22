import { describe, expect, it } from "vitest";

import type { PhotoEntry } from "../photos/catalog";
import {
  assignArtwork,
  type ArtSlot,
  type ArtworkPlacardCopy,
  type SlotAssignment,
} from "./assign";

const PLACARD: ArtworkPlacardCopy = {
  title: "Plate pending",
  series: "Test Series",
  note: "This frame carries its placard.",
};

function entry(id: string): PhotoEntry {
  return {
    id,
    title: `Artwork ${id}`,
    series: "Test Series",
    src: `/art/${id}.webp`,
  };
}

function pool(...ids: string[]): PhotoEntry[] {
  return ids.map(entry);
}

function slot(
  slotId: string,
  entries: PhotoEntry[],
  extra: Partial<ArtSlot> = {},
): ArtSlot {
  return { slotId, pool: entries, placard: PLACARD, ...extra };
}

function assignedIds(
  assignments: Map<string, SlotAssignment>,
): string[] {
  const ids: string[] = [];
  for (const assignment of assignments.values()) {
    if (assignment.kind === "artwork") {
      ids.push(...assignment.entries.map((e) => e.id));
    }
  }
  return ids;
}

describe("assignArtwork", () => {
  it("never assigns the same artwork to two slots", () => {
    const shared = pool("a", "b", "c", "d");
    const assignments = assignArtwork([
      slot("one", shared, { want: 2 }),
      slot("two", shared, { want: 2 }),
      slot("three", shared, { want: 2 }),
    ]);
    const ids = assignedIds(assignments);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(4);
  });

  it("falls back to the placard, never a repeat, when the pool runs out", () => {
    const assignments = assignArtwork([
      slot("one", pool("a")),
      slot("two", pool("a")),
      slot("three", pool("a")),
    ]);
    expect(assignments.get("one")?.kind).toBe("artwork");
    expect(assignments.get("two")).toEqual({
      kind: "placard",
      placard: PLACARD,
    });
    expect(assignments.get("three")?.kind).toBe("placard");
  });

  it("holds reserved ids out of every pool", () => {
    const assignments = assignArtwork(
      [slot("frame", pool("hero-pick", "other"))],
      ["hero-pick"],
    );
    const assignment = assignments.get("frame");
    expect(assignment?.kind).toBe("artwork");
    if (assignment?.kind === "artwork") {
      expect(assignment.entries.map((e) => e.id)).toEqual(["other"]);
    }
  });

  it("treats two entries sharing one source as the same artwork", () => {
    const dupe: PhotoEntry = {
      id: "alias",
      title: "Alias",
      series: "Test Series",
      src: "/art/a.webp",
    };
    const assignments = assignArtwork([
      slot("one", [entry("a"), dupe]),
      slot("two", [entry("a"), dupe]),
    ]);
    const ids = assignedIds(assignments);
    expect(ids).toEqual(["a"]);
    expect(assignments.get("two")?.kind).toBe("placard");
  });

  it("gives a carousel a disjoint rotation set", () => {
    const shared = pool("a", "b", "c", "d", "e");
    const assignments = assignArtwork([
      slot("carousel", shared, { want: 3 }),
      slot("frame", shared, { want: 2 }),
    ]);
    const carousel = assignments.get("carousel");
    const frame = assignments.get("frame");
    expect(carousel?.kind).toBe("artwork");
    expect(frame?.kind).toBe("artwork");
    if (carousel?.kind === "artwork" && frame?.kind === "artwork") {
      const carouselIds = new Set(carousel.entries.map((e) => e.id));
      expect(frame.entries.every((e) => !carouselIds.has(e.id))).toBe(true);
      expect(carousel.entries).toHaveLength(3);
    }
  });

  it("shares a short pool fairly instead of starving later slots", () => {
    const assignments = assignArtwork([
      slot("one", pool("a", "b", "c"), { want: 2 }),
      slot("two", pool("a", "b", "c"), { want: 2 }),
      slot("three", pool("a", "b", "c"), { want: 2 }),
    ]);
    for (const slotId of ["one", "two", "three"]) {
      const assignment = assignments.get(slotId);
      expect(assignment?.kind).toBe("artwork");
      if (assignment?.kind === "artwork") {
        expect(assignment.entries).toHaveLength(1);
      }
    }
  });

  it("respects the starting offset when scanning a pool", () => {
    const assignments = assignArtwork([
      slot("frame", pool("a", "b", "c"), { offset: 2 }),
    ]);
    const assignment = assignments.get("frame");
    expect(assignment?.kind).toBe("artwork");
    if (assignment?.kind === "artwork") {
      expect(assignment.entries[0].id).toBe("c");
    }
  });

  it("assigns the placard to a slot with an empty pool", () => {
    const assignments = assignArtwork([slot("comic", [])]);
    expect(assignments.get("comic")).toEqual({
      kind: "placard",
      placard: PLACARD,
    });
  });
});
