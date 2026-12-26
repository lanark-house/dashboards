// A polled data feed that survives its source. The last good value is
// held through any failure — a rejected load, a timeout, or a source
// that answers without data — and only marked stale; the next success
// replaces it. Framework-free so the recovery rules are testable;
// components subscribe through useSyncExternalStore.

export interface FeedSnapshot<T> {
  /** The last good value; null only until the first success. */
  data: T | null;
  /** True while the latest load failed and `data` is held over. */
  stale: boolean;
}

export interface PolledFeed<T> {
  getSnapshot: () => FeedSnapshot<T>;
  subscribe: (listener: () => void) => () => void;
  /** Loads now, then on every interval until the returned stop. */
  start: () => () => void;
  refresh: () => Promise<void>;
  /** Takes a value delivered outside the poll. A load already in
   * flight is older than it, so that load's outcome is dropped. */
  accept: (data: T) => void;
}

export function createPolledFeed<T>(options: {
  /** Resolves null when the source answers but has no data. */
  load: () => Promise<T | null>;
  intervalMs: number;
}): PolledFeed<T> {
  let snapshot: FeedSnapshot<T> = { data: null, stale: false };
  // Bumped by every load and every accept: only the newest may land.
  let sequence = 0;
  const listeners = new Set<() => void>();

  const publish = (next: FeedSnapshot<T>) => {
    if (next.data === snapshot.data && next.stale === snapshot.stale) return;
    snapshot = next;
    for (const listener of listeners) listener();
  };

  const refresh = async () => {
    const ticket = ++sequence;
    let data: T | null = null;
    try {
      data = await options.load();
    } catch {
      // A failed load is the same as no data: hold what we have.
    }
    if (ticket !== sequence) return;
    publish(
      data === null
        ? { data: snapshot.data, stale: snapshot.data !== null }
        : { data, stale: false },
    );
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start: () => {
      void refresh();
      const timer = setInterval(() => void refresh(), options.intervalMs);
      return () => clearInterval(timer);
    },
    refresh,
    accept: (data) => {
      sequence++;
      publish({ data, stale: false });
    },
  };
}

/** A hung request must fail before the next poll is due, or it would
 * leave the feed neither fresh nor stale. */
const LOAD_TIMEOUT_MS = 15_000;

/** Reads one of the dashboard's own `{ status, data }` endpoints. */
export async function loadEnvelope<T>(url: string): Promise<T | null> {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(LOAD_TIMEOUT_MS),
  });
  const json = (await response.json()) as { status?: string; data?: T | null };
  return json.status === "success" ? (json.data ?? null) : null;
}
