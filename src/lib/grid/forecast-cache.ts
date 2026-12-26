// The forecast comes from a Home Assistant service call, not an
// entity, so a grid rebuilt on every state change must not repeat it.
// The last good forecast is served at once while a refresh runs
// behind it, and is held through failed refreshes up to a limit.

export interface ForecastCache<T> {
  get: () => Promise<T | null>;
  /** The source changed: refresh on the next read. */
  invalidate: () => void;
}

export function createForecastCache<T>(options: {
  /** Resolves null on failure. */
  load: () => Promise<T | null>;
  /** Called when a refresh replaces a forecast already served. */
  onRefresh: () => void;
  ttlMs: number;
  /** How long a forecast may outlive its last successful load. */
  holdMs: number;
  /** The pause between attempts while loads are failing. */
  retryMs: number;
}): ForecastCache<T> {
  let held: { value: T; at: number } | null = null;
  let refreshAt = 0;
  let generation = 0;
  let inFlight: Promise<void> | null = null;

  const refresh = async () => {
    const started = generation;
    const value = await options.load().catch(() => null);
    const now = Date.now();
    if (value === null) {
      refreshAt = now + options.retryMs;
      return;
    }
    const replaced = held !== null;
    held = { value, at: now };
    // Invalidated mid-load: keep the value but refresh again.
    refreshAt = started === generation ? now + options.ttlMs : 0;
    if (replaced) options.onRefresh();
  };

  return {
    get: async () => {
      if (held && Date.now() - held.at > options.holdMs) held = null;
      if (Date.now() >= refreshAt) {
        inFlight ??= refresh().finally(() => (inFlight = null));
      }
      if (!held && inFlight) await inFlight;
      return held ? (held as { value: T }).value : null;
    },
    invalidate: () => {
      generation++;
      refreshAt = 0;
    },
  };
}
