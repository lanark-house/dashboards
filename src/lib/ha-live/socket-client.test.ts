import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { backoffDelay, HaSocketClient, type OpenTransport } from "./socket-client";

/** A stand-in socket per connection, driven by the test. */
function harness() {
  const sockets: {
    sent: Record<string, unknown>[];
    closed: boolean;
    receive: (message: unknown) => void;
    receiveRaw: (data: string) => void;
    fail: () => void;
  }[] = [];
  const open: OpenTransport = ({ onMessage, onClose }) => {
    const socket = {
      sent: [] as Record<string, unknown>[],
      closed: false,
      receive: (message: unknown) => onMessage(JSON.stringify(message)),
      receiveRaw: onMessage,
      fail: onClose,
    };
    sockets.push(socket);
    return {
      send: (data) => void socket.sent.push(JSON.parse(data)),
      close: () => void (socket.closed = true),
    };
  };
  const onChange = vi.fn();
  const client = new HaSocketClient({ open, token: "secret", onChange });
  const handshake = (state = "off") => {
    const socket = sockets[sockets.length - 1];
    socket.receive({ type: "auth_required" });
    socket.receive({ type: "auth_ok" });
    const id = socket.sent[socket.sent.length - 1].id;
    socket.receive({ id, type: "result", success: true });
    socket.receive({ id, type: "event", event: { a: { "light.a": { s: state } } } });
    return { socket, id };
  };
  return { client, sockets, onChange, handshake };
}

describe("HaSocketClient", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("authenticates, subscribes, and follows changes", () => {
    const { client, onChange, handshake } = harness();
    client.start();
    expect(client.states()).toBeNull();
    const { socket, id } = handshake();
    expect(socket.sent[0]).toEqual({ type: "auth", access_token: "secret" });
    expect(socket.sent[1]).toMatchObject({ type: "subscribe_entities" });
    expect(client.states()).toMatchObject([{ state: "off" }]);

    socket.receive({
      id,
      type: "event",
      event: { c: { "light.a": { "+": { s: "on" } } } },
    });
    expect(client.states()).toMatchObject([{ state: "on" }]);
    expect(onChange).toHaveBeenLastCalledWith(["light.a"]);
  });

  it("stops vouching for its picture when the socket drops, then rebuilds it", () => {
    const { client, sockets, handshake } = harness();
    client.start();
    handshake("off").socket.fail();
    expect(client.states()).toBeNull();

    vi.advanceTimersByTime(1_000);
    expect(sockets).toHaveLength(2);
    handshake("on");
    expect(client.states()).toMatchObject([{ state: "on" }]);
  });

  it("backs off while connecting keeps failing, and resets once live", () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    const { client, sockets, handshake } = harness();
    client.start();
    for (const delay of [1_000, 2_000, 4_000]) {
      const count = sockets.length;
      sockets[count - 1].fail();
      vi.advanceTimersByTime(delay - 1);
      expect(sockets).toHaveLength(count);
      vi.advanceTimersByTime(1);
      expect(sockets).toHaveLength(count + 1);
    }
    handshake().socket.fail();
    vi.advanceTimersByTime(1_000);
    expect(sockets).toHaveLength(5);
  });

  it("caps the backoff and jitters it", () => {
    expect(backoffDelay(0, () => 0)).toBe(500);
    expect(backoffDelay(50, () => 1)).toBe(60_000);
  });

  it("retries a rejected token slowly", () => {
    const { client, sockets } = harness();
    client.start();
    sockets[0].receive({ type: "auth_required" });
    sockets[0].receive({ type: "auth_invalid" });
    vi.advanceTimersByTime(5 * 60_000 - 1);
    expect(sockets).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(2);
  });

  it("replaces a socket that goes silent", () => {
    const { client, sockets, handshake } = harness();
    client.start();
    const { socket } = handshake();
    vi.advanceTimersByTime(30_000);
    const ping = socket.sent[socket.sent.length - 1];
    expect(ping).toMatchObject({ type: "ping" });
    socket.receive({ id: ping.id, type: "pong" });
    vi.advanceTimersByTime(30_000 + 9_999);
    expect(client.states()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(client.states()).toBeNull();
    expect(socket.closed).toBe(true);
    vi.advanceTimersByTime(1_000);
    expect(sockets).toHaveLength(2);
  });

  it("gives up on a handshake that never finishes", () => {
    const { client, sockets } = harness();
    client.start();
    vi.advanceTimersByTime(15_000 + 1_000);
    expect(sockets[0].closed).toBe(true);
    expect(sockets).toHaveLength(2);
  });

  it("reconnects after an unreadable message, ignoring the old socket", () => {
    const { client, sockets, handshake } = harness();
    client.start();
    const { socket } = handshake();
    socket.receiveRaw("{");
    expect(client.states()).toBeNull();
    vi.advanceTimersByTime(1_000);
    socket.fail();
    handshake("on");
    expect(client.states()).toMatchObject([{ state: "on" }]);
    expect(sockets).toHaveLength(2);
  });

  it("does not reconnect once stopped", () => {
    const { client, sockets, handshake } = harness();
    client.start();
    handshake();
    client.stop();
    vi.advanceTimersByTime(10 * 60_000);
    expect(sockets).toHaveLength(1);
  });
});
