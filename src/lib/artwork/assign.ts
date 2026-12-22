import type { PhotoEntry } from "../photos/catalog";

/** The copy a slot shows when its pool is exhausted: a typographic
 * editorial placard that labels itself, never a repeated artwork. */
export interface ArtworkPlacardCopy {
  title: string;
  series: string;
  note: string;
}

/** One art-bearing slot in a render: a hero plate, a photo frame, a
 * carousel. Slots are assigned in array order, so callers list them
 * in priority order (named plates before generated fill). */
export interface ArtSlot {
  slotId: string;
  /** Candidate artworks in preference order. */
  pool: readonly PhotoEntry[];
  /** How many artworks the slot can use (a carousel rotates within
   * its assigned set). Defaults to 1. */
  want?: number;
  /** Starting offset into the pool, staggering where each slot
   * begins its scan. Defaults to 0. */
  offset?: number;
  /** Placard copy when no artwork remains for this slot. */
  placard: ArtworkPlacardCopy;
}

export type SlotAssignment =
  | { kind: "artwork"; entries: PhotoEntry[] }
  | { kind: "placard"; placard: ArtworkPlacardCopy };

/**
 * Assigns artwork to every art-bearing slot of one render cycle.
 *
 * The guarantee: no artwork id — and no image source — is assigned
 * to more than one slot, and never twice within a slot, so the same
 * artwork cannot appear twice on screen at once. Ids in
 * `reservedIds` (the hero plate's theme artwork) are held out of
 * every pool. Distribution is round-robin: each pass gives every
 * unsatisfied slot its next pick before any slot takes another, so
 * a short pool is shared fairly and the slots it cannot cover fall
 * back to their placard rather than repeating a neighbour's plate.
 */
export function assignArtwork(
  slots: readonly ArtSlot[],
  reservedIds: Iterable<string> = [],
): Map<string, SlotAssignment> {
  const usedIds = new Set<string>(reservedIds);
  const usedSrcs = new Set<string>();
  const assigned = new Map<string, PhotoEntry[]>(
    slots.map((slot) => [slot.slotId, []]),
  );

  const takeNext = (slot: ArtSlot): boolean => {
    const entries = assigned.get(slot.slotId) ?? [];
    const start = (slot.offset ?? 0) + entries.length;
    for (let step = 0; step < slot.pool.length; step += 1) {
      const entry = slot.pool[(start + step) % slot.pool.length];
      if (!usedIds.has(entry.id) && !usedSrcs.has(entry.src)) {
        usedIds.add(entry.id);
        usedSrcs.add(entry.src);
        entries.push(entry);
        assigned.set(slot.slotId, entries);
        return true;
      }
    }
    return false;
  };

  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const slot of slots) {
      const entries = assigned.get(slot.slotId) ?? [];
      if (entries.length < (slot.want ?? 1) && takeNext(slot)) {
        progressed = true;
      }
    }
  }

  const result = new Map<string, SlotAssignment>();
  for (const slot of slots) {
    const entries = assigned.get(slot.slotId) ?? [];
    result.set(
      slot.slotId,
      entries.length > 0
        ? { kind: "artwork", entries }
        : { kind: "placard", placard: slot.placard },
    );
  }
  return result;
}
