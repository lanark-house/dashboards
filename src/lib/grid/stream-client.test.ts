import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { connectStream, STREAM_SILENCE_MS } from "./stream-client";

class FakeSource {
  closed = false;
  private handlers = new Map<string, (event: MessageEvent<string>) => void>();
  addEventListener(type: string, handler: (event: MessageEvent<string>) => void) {
    this.handlers.set(type, handler);
  }
  close() {
    this.closed = true;
  }
  emit(type: string, data = "") {
    this.handlers.get(type)?.({ data } as MessageEvent<string>);
  }
}

describe("connectStream", () => {
  let sources: FakeSource[];
  const onData = vi.fn();
  const connect = () =>
    connectStream<number>({
      open: () => {
        const source = new FakeSource();
        sources.push(source);
        return source;
      },
      onData,
    });

  beforeEach(() => {
    vi.useFakeTimers();
    sources = [];
    onData.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("delivers grid data and ignores what it cannot read", () => {
    connect();
    sources[0].emit("grid", '{"status":"success","data":7}');
    sources[0].emit("grid", "{");
    expect(onData.mock.calls).toEqual([[7]]);
  });

  it("reopens with backoff after errors, and resets once alive", () => {
    connect();
    sources[0].emit("error");
    expect(sources[0].closed).toBe(true);
    vi.advanceTimersByTime(1_000);
    sources[1].emit("error");
    vi.advanceTimersByTime(1_999);
    expect(sources).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sources).toHaveLength(3);
    sources[2].emit("ping");
    sources[2].emit("error");
    vi.advanceTimersByTime(1_000);
    expect(sources).toHaveLength(4);
  });

  it("replaces a stream that goes silent", () => {
    connect();
    vi.advanceTimersByTime(STREAM_SILENCE_MS - 1);
    sources[0].emit("ping");
    vi.advanceTimersByTime(STREAM_SILENCE_MS - 1);
    expect(sources[0].closed).toBe(false);
    vi.advanceTimersByTime(1 + 1_000);
    expect(sources).toHaveLength(2);
  });

  it("closes for good when stopped", () => {
    const stop = connect();
    stop();
    sources[0].emit("error");
    vi.advanceTimersByTime(120_000);
    expect(sources).toHaveLength(1);
    expect(sources[0].closed).toBe(true);
  });
});
