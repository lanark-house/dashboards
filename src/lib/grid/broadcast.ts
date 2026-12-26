// Fans grid data out to the open browser streams. Changes arriving
// together are folded into one build, builds never overlap, and a
// stream is only sent data that differs from what it last received.

export interface GridBroadcast<T> {
  /** The listener receives the current data, then every change. */
  subscribe: (listener: (data: T) => void) => () => void;
  /** Something the data is built from has changed. */
  notify: () => void;
}

export function createBroadcast<T extends { fetchedAt: string }>(options: {
  build: () => Promise<T | null>;
  coalesceMs: number;
}): GridBroadcast<T> {
  /** Each listener, with a key for the data it last received. */
  const listeners = new Map<(data: T) => void, string | null>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let building = false;
  let dirty = false;

  const run = async () => {
    timer = null;
    if (listeners.size === 0) return;
    building = true;
    dirty = false;
    const data = await options.build().catch((error: unknown) => {
      console.error("grid: build for the live stream failed", error);
      return null;
    });
    building = false;
    if (data) {
      const key = JSON.stringify({ ...data, fetchedAt: null });
      for (const [listener, last] of listeners) {
        if (last === key) continue;
        listeners.set(listener, key);
        listener(data);
      }
    }
    if (dirty) notify();
  };

  const notify = () => {
    if (building) dirty = true;
    else timer ??= setTimeout(() => void run(), options.coalesceMs);
  };

  return {
    subscribe: (listener) => {
      listeners.set(listener, null);
      notify();
      return () => listeners.delete(listener);
    },
    notify,
  };
}
