import { FROGGY_ARTWORK } from "../artwork/catalog";

export interface PhotoEntry {
  id: string;
  title: string;
  series: string;
  /** Image URL. */
  src: string;
  credit?: string;
}

/**
 * The built-in photo catalog: the Froggy artwork set. Photo frames
 * show real artwork the dashboard owns; a curated manifest (served
 * by /api/photos) replaces this set when one is configured.
 */
export const BUILTIN_PHOTOS: PhotoEntry[] = FROGGY_ARTWORK;

/**
 * Validates an unknown manifest payload into photo entries.
 * Entries repeating an id or a source already seen are dropped:
 * the frame never shows the same image twice.
 */
export function parsePhotoManifest(value: unknown): PhotoEntry[] | null {
  if (!Array.isArray(value)) return null;
  const entries: PhotoEntry[] = [];
  const seenIds = new Set<string>();
  const seenSrcs = new Set<string>();
  for (const item of value) {
    const record = item as Record<string, unknown>;
    if (
      typeof record?.id === "string" &&
      typeof record?.title === "string" &&
      typeof record?.src === "string" &&
      !seenIds.has(record.id) &&
      !seenSrcs.has(record.src)
    ) {
      seenIds.add(record.id);
      seenSrcs.add(record.src);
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
