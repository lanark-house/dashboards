import { Agent, WebSocket } from "undici";

import type { OpenTransport } from "./socket-client";

/** Opens Home Assistant's websocket API with undici, verifying the
 * certificate against `tlsServername` when one is given. */
export function undiciTransport(
  baseUrl: string,
  tlsServername: string | undefined,
): OpenTransport {
  const url = `${baseUrl.replace(/\/$/, "").replace(/^http/, "ws")}/api/websocket`;
  // A websocket upgrade is HTTP/1.1; without this the agent may agree
  // on HTTP/2 with a proxy in front of Home Assistant.
  const dispatcher = new Agent({
    allowH2: false,
    connect: tlsServername ? { servername: tlsServername } : {},
  });
  return ({ onMessage, onClose }) => {
    const socket = new WebSocket(url, { dispatcher });
    socket.addEventListener("message", (event) => {
      if (typeof event.data === "string") onMessage(event.data);
    });
    // An error is always followed by a close.
    socket.addEventListener("error", () => {});
    socket.addEventListener("close", onClose);
    return {
      send: (data) => socket.send(data),
      close: () => socket.close(),
    };
  };
}
