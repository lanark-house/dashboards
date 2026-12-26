// The browser's side of the live grid stream. It reopens the stream
// itself, with backoff, on any error or silence; the grid's poll runs
// regardless, so nothing depends on the stream ever connecting.

/** The parts of EventSource used here, so tests can stand one in. */
export interface EventSourceLike {
  addEventListener(
    type: string,
    listener: (event: MessageEvent<string>) => void,
  ): void;
  close(): void;
}

/** The server pings well inside this; longer means a dead stream. */
export const STREAM_SILENCE_MS = 45_000;
const RETRY_MIN_MS = 1_000;
const RETRY_MAX_MS = 30_000;

export function connectStream<T>(options: {
  open: () => EventSourceLike;
  onData: (data: T) => void;
}): () => void {
  let source: EventSourceLike | null = null;
  let timer: ReturnType<typeof setTimeout>;
  let attempt = 0;

  const reopen = () => {
    source?.close();
    source = null;
    clearTimeout(timer);
    const delay = Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** attempt++);
    timer = setTimeout(connect, delay);
  };

  const connect = () => {
    let opened: EventSourceLike;
    try {
      opened = options.open();
    } catch {
      reopen();
      return;
    }
    source = opened;
    timer = setTimeout(reopen, STREAM_SILENCE_MS);
    const alive = () => {
      attempt = 0;
      clearTimeout(timer);
      timer = setTimeout(reopen, STREAM_SILENCE_MS);
    };
    opened.addEventListener("ping", () => {
      if (source === opened) alive();
    });
    opened.addEventListener("grid", (event) => {
      if (source !== opened) return;
      alive();
      try {
        const { data } = JSON.parse(event.data) as { data?: T | null };
        if (data) options.onData(data);
      } catch {
        // An unreadable message changes nothing; the poll covers it.
      }
    });
    opened.addEventListener("error", () => {
      if (source === opened) reopen();
    });
  };

  connect();
  return () => {
    clearTimeout(timer);
    source?.close();
    source = null;
  };
}
