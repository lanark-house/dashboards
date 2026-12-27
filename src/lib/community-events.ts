// Community events aggregation: the server-side half of the
// Row 4 events card. Configured sources (COMMUNITY_EVENT_SOURCES
// in src/lib/grid/config.ts) are fetched, parsed, and normalized
// into ONE feed — merged, sorted by start time, upcoming only —
// so the card renders a single list and a new source is a config
// entry, not a card change. Nothing here invents an event: a
// source that fails contributes nothing, and when every source
// fails the route answers unavailable (or the last good read,
// explicitly marked stale with its original fetched-at time).

import {
  COMMUNITY_EVENT_SOURCES,
  COMMUNITY_EVENTS_LIMIT,
  type CommunityEventSourceConfig,
} from "./grid/config";

export interface CommunityEvent {
  title: string;
  /** ISO 8601 start instant (UTC). */
  startsAt: string;
  /** ISO 8601 end instant, when the source states one. */
  endsAt: string | null;
  /** Venue name from the source, when it states one. */
  location: string | null;
  /** The source's own page for the event, when it states one. */
  url: string | null;
  /** Geography label of the contributing source (e.g. "Calgary"). */
  sourceLabel: string;
}

export interface CommunityEventSourceStatus {
  id: string;
  label: string;
  ok: boolean;
}

export interface CommunityEventsData {
  /** When the events were actually read from their sources. A
   * stale answer keeps the original read time — it is never
   * refreshed to make old data look new. */
  fetchedAt: string;
  /** True when this answer is the last good read, served because
   * the latest refresh failed. */
  stale: boolean;
  sources: CommunityEventSourceStatus[];
  events: CommunityEvent[];
}

type FetchImpl = (url: string, init?: RequestInit) => Promise<Response>;

const FETCH_TIMEOUT_MS = 10_000;
/** The sources update at most twice a day; a 20-minute server
 * cache is far fresher than the data and keeps the card's polls
 * off the public feeds. */
const CACHE_TTL_MS = 20 * 60_000;

/** Decode the entities RSS text carries: the named set plus
 * decimal and hex numeric references (Trumba emits both). */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The text of the first <tag> in an XML block, entity-decoded
 * and trimmed, or null when the tag is absent or empty. */
function tagText(block: string, tag: string): string | null {
  const match = new RegExp(
    `<${escapeRegExp(tag)}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapeRegExp(tag)}>`,
  ).exec(block);
  if (!match) return null;
  const raw = match[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1");
  const text = decodeEntities(raw).trim();
  return text === "" ? null : text;
}

function toIso(text: string | null): string | null {
  if (!text) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Parse one Trumba RSS 2.0 feed into normalized events. The
 * xCal fields carry the structured values (dtstart/dtend are UTC
 * instants, location the venue); items without a title or a
 * parseable start are dropped rather than guessed at.
 */
export function parseTrumbaRss(
  xml: string,
  sourceLabel: string,
): CommunityEvent[] {
  const events: CommunityEvent[] = [];
  const blocks = xml.replace(/^\uFEFF/, "").match(/<item\b[^>]*>[\s\S]*?<\/item>/g) ?? [];
  for (const block of blocks) {
    const title = tagText(block, "title");
    const startsAt = toIso(tagText(block, "xCal:dtstart"));
    if (!title || !startsAt) continue;
    events.push({
      title,
      startsAt,
      endsAt: toIso(tagText(block, "xCal:dtend")),
      location: tagText(block, "xCal:location"),
      url: tagText(block, "link"),
      sourceLabel,
    });
  }
  return events;
}

const PARSERS: Record<
  CommunityEventSourceConfig["format"],
  (xml: string, sourceLabel: string) => CommunityEvent[]
> = {
  "trumba-rss": parseTrumbaRss,
};

/**
 * Merge per-source event lists into the one feed: drop events
 * that have already ended, dedupe exact repeats (the same title,
 * start, and venue from overlapping sources), sort by start time,
 * and cap the list.
 */
export function mergeEvents(
  lists: CommunityEvent[][],
  now: Date,
  limit: number,
): CommunityEvent[] {
  const seen = new Set<string>();
  const merged: CommunityEvent[] = [];
  for (const event of lists.flat()) {
    const end = new Date(event.endsAt ?? event.startsAt).getTime();
    if (Number.isNaN(end) || end < now.getTime()) continue;
    const key = `${event.title}|${event.startsAt}|${event.location ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(event);
  }
  merged.sort(
    (a, b) =>
      a.startsAt.localeCompare(b.startsAt) || a.title.localeCompare(b.title),
  );
  return merged.slice(0, limit);
}

export interface AggregateResult {
  sources: CommunityEventSourceStatus[];
  events: CommunityEvent[];
}

/**
 * Fetch and merge every configured source. A source that errors
 * or answers non-200 is marked not-ok and contributes nothing;
 * the result is null only when EVERY source failed, so the
 * caller can fall back to its last good read.
 */
export async function aggregateCommunityEvents(
  sources: CommunityEventSourceConfig[],
  options: { now?: Date; fetchImpl?: FetchImpl; limit?: number } = {},
): Promise<AggregateResult | null> {
  const now = options.now ?? new Date();
  const fetchImpl = options.fetchImpl ?? fetch;
  const limit = options.limit ?? COMMUNITY_EVENTS_LIMIT;

  const settled = await Promise.allSettled(
    sources.map(async (source) => {
      const res = await fetchImpl(source.url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return PARSERS[source.format](await res.text(), source.label);
    }),
  );

  const statuses: CommunityEventSourceStatus[] = [];
  const lists: CommunityEvent[][] = [];
  let anyOk = false;
  settled.forEach((result, index) => {
    const source = sources[index];
    const ok = result.status === "fulfilled";
    if (ok) {
      anyOk = true;
      lists.push(result.value);
    }
    statuses.push({ id: source.id, label: source.label, ok });
  });
  if (!anyOk) return null;
  return { sources: statuses, events: mergeEvents(lists, now, limit) };
}

let cache: { data: CommunityEventsData; expiresAt: number } | null = null;

/**
 * The route's read: fresh cache when it is inside its TTL, a live
 * aggregation past it, and — when the live read fails outright —
 * the last good read marked stale with its original fetchedAt.
 * Null only when nothing has ever been read successfully.
 */
export async function getCommunityEvents(
  options: { now?: Date; fetchImpl?: FetchImpl } = {},
): Promise<CommunityEventsData | null> {
  const now = options.now ?? new Date();
  if (cache && now.getTime() < cache.expiresAt) return cache.data;
  const result = await aggregateCommunityEvents(COMMUNITY_EVENT_SOURCES, {
    now,
    fetchImpl: options.fetchImpl,
  });
  if (result) {
    const data: CommunityEventsData = {
      fetchedAt: now.toISOString(),
      stale: false,
      sources: result.sources,
      events: result.events,
    };
    cache = { data, expiresAt: now.getTime() + CACHE_TTL_MS };
    return data;
  }
  return cache ? { ...cache.data, stale: true } : null;
}
