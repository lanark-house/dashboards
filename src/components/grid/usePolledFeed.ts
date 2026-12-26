"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import {
  createPolledFeed,
  loadEnvelope,
  type FeedSnapshot,
} from "../../lib/grid/polled-feed";

/** Polls one of the dashboard's own endpoints, holding the last good
 * data through failures. The url and interval are fixed at mount. */
export function usePolledFeed<T>(
  url: string,
  intervalMs: number,
): FeedSnapshot<T> {
  const [feed] = useState(() =>
    createPolledFeed<T>({ load: () => loadEnvelope<T>(url), intervalMs }),
  );
  useEffect(() => feed.start(), [feed]);
  return useSyncExternalStore(
    feed.subscribe,
    feed.getSnapshot,
    feed.getSnapshot,
  );
}
