"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import {
  createPolledFeed,
  loadEnvelope,
  type FeedSnapshot,
} from "../../lib/grid/polled-feed";
import { connectStream } from "../../lib/grid/stream-client";

/** Polls one of the dashboard's own endpoints, holding the last good
 * data through failures. With a stream url, changes pushed there land
 * between polls. The arguments are fixed at mount. */
export function usePolledFeed<T>(
  url: string,
  intervalMs: number,
  streamUrl?: string,
): FeedSnapshot<T> {
  const [feed] = useState(() =>
    createPolledFeed<T>({ load: () => loadEnvelope<T>(url), intervalMs }),
  );
  useEffect(() => feed.start(), [feed]);
  useEffect(() => {
    if (!streamUrl) return;
    return connectStream<T>({
      open: () => new EventSource(streamUrl),
      onData: feed.accept,
    });
  }, [feed, streamUrl]);
  return useSyncExternalStore(
    feed.subscribe,
    feed.getSnapshot,
    feed.getSnapshot,
  );
}
