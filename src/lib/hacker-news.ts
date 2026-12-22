// Hacker News top stories from the public Hacker News API
// (hacker-news.firebaseio.com, no key). The Tidbyt community
// Hacker News app shows the front page's titles and scores on a
// glanceable display; this module parses the API's item payloads
// into that same list, keeping the API's ranking order.

export interface HackerNewsStory {
  id: number;
  title: string;
  /** Points, or null when the item reports none. */
  score: number | null;
  /** Comment count (descendants), or null when unreported. */
  comments: number | null;
  author: string | null;
  /** Unix seconds when the story was submitted, or null. */
  time: number | null;
  /** The story's own URL, or its Hacker News item page for
   * text posts (Ask HN and friends) that carry no URL. */
  url: string;
}

export interface HackerNewsData {
  stories: HackerNewsStory[];
  total: number;
  /** Highest score among the stories, or null when none report one. */
  topScore: number | null;
}

export const HN_ITEM_URL = "https://news.ycombinator.com/item?id=";
const HN_API = "https://hacker-news.firebaseio.com/v0";
/** Stories fetched per refresh; the widget shows the first few. */
export const HN_FETCH_COUNT = 8;

function finiteOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Parse one Hacker News item payload into a story, or null when
 * it is not a live story (deleted, dead, a comment/job/poll, or
 * missing its title). */
export function parseStory(payload: unknown): HackerNewsStory | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as Record<string, unknown>;
  if (raw.deleted === true || raw.dead === true) return null;
  if (raw.type !== "story") return null;
  if (typeof raw.id !== "number" || !Number.isFinite(raw.id)) return null;
  if (typeof raw.title !== "string" || !raw.title.trim()) return null;
  const url =
    typeof raw.url === "string" && raw.url.startsWith("https://")
      ? raw.url
      : `${HN_ITEM_URL}${raw.id}`;
  return {
    id: raw.id,
    title: raw.title.trim(),
    score: finiteOrNull(raw.score),
    comments: finiteOrNull(raw.descendants),
    author: typeof raw.by === "string" && raw.by ? raw.by : null,
    time: finiteOrNull(raw.time),
    url,
  };
}

/** Parse item payloads in ranking order into the data shape.
 * Returns null when no payload is a live story, so callers
 * degrade rather than inventing headlines. */
export function parseHackerNews(payloads: unknown): HackerNewsData | null {
  if (!Array.isArray(payloads)) return null;
  const stories = payloads
    .map((p) => parseStory(p))
    .filter((s): s is HackerNewsStory => s !== null);
  if (stories.length === 0) return null;
  const scores = stories
    .map((s) => s.score)
    .filter((v): v is number => v !== null);
  return {
    stories,
    total: stories.length,
    topScore: scores.length ? Math.max(...scores) : null,
  };
}

/** Age of a story as a short label: "12m", "3h", "2d".
 * A missing or future timestamp reads "—". */
export function formatAge(time: number | null, nowSeconds: number): string {
  if (time === null || !Number.isFinite(time)) return "—";
  const seconds = Math.max(0, Math.floor(nowSeconds - time));
  if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

/** Fetch the current top stories from the public API. Returns
 * null on any failure or empty front page, so the route degrades. */
export async function getHackerNewsData(
  fetchFn: typeof fetch = fetch,
): Promise<HackerNewsData | null> {
  try {
    const idsRes = await fetchFn(`${HN_API}/topstories.json`, {
      cache: "no-store",
    });
    if (!idsRes.ok) return null;
    const ids: unknown = await idsRes.json();
    if (!Array.isArray(ids)) return null;
    const topIds = ids
      .filter((id): id is number => typeof id === "number")
      .slice(0, HN_FETCH_COUNT);
    if (topIds.length === 0) return null;
    const items = await Promise.all(
      topIds.map(async (id) => {
        const res = await fetchFn(`${HN_API}/item/${id}.json`, {
          cache: "no-store",
        });
        return res.ok ? ((await res.json()) as unknown) : null;
      }),
    );
    return parseHackerNews(items);
  } catch {
    return null;
  }
}
