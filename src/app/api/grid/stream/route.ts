import {
  getGridData,
  isGridEntity,
  onForecastRefresh,
  type GridData,
} from "@/lib/home-assistant";
import { createBroadcast } from "@/lib/grid/broadcast";
import { STREAM_COALESCE_MS, STREAM_PING_MS } from "@/lib/grid/config";
import { onLiveChange } from "@/lib/ha-live";
import { processSingleton } from "@/lib/process-singleton";

/** The one broadcast behind every open stream, and the closers that
 * end those streams on shutdown: the server waits for open responses
 * before it exits, and these never finish by themselves. */
const live = () =>
  processSingleton("grid-stream", () => {
    const broadcast = createBroadcast<GridData>({
      build: getGridData,
      coalesceMs: STREAM_COALESCE_MS,
    });
    onLiveChange((entityIds) => {
      if (entityIds.some(isGridEntity)) broadcast.notify();
    });
    onForecastRefresh(broadcast.notify);

    const closers = new Set<() => void>();
    const state = { broadcast, closers, stopping: false };
    const closeAll = () => {
      state.stopping = true;
      for (const close of [...closers]) close();
    };
    process.once("SIGTERM", closeAll);
    process.once("SIGINT", closeAll);
    return state;
  });

/**
 * Server-sent events carrying the grid's data: `grid` events hold the
 * same envelope GET /api/grid answers with, sent on connect and on
 * every change; `ping` events keep the stream demonstrably alive.
 */
export async function GET(request: Request) {
  const { broadcast, closers, stopping } = live();
  // Browsers reopen a closed stream over a connection they already
  // have, which would keep a stopping server from ever exiting.
  if (stopping) {
    return new Response(null, { status: 503, headers: { Connection: "close" } });
  }
  const encoder = new TextEncoder();
  let close = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      const unsubscribe = broadcast.subscribe((data) =>
        send("grid", {
          status: "success",
          timestamp: new Date().toISOString(),
          data,
        }),
      );
      const ping = setInterval(() => send("ping", null), STREAM_PING_MS);
      close = () => {
        if (!closers.delete(close)) return;
        unsubscribe();
        clearInterval(ping);
        try {
          controller.close();
        } catch {
          // The browser already cancelled the stream.
        }
      };
      closers.add(close);
      request.signal.addEventListener("abort", close);
      send("ping", null);
    },
    cancel: () => close(),
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform keeps compression from buffering the events.
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
