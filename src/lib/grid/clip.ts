// The rules for an event clip: which part of it loops, and what of a
// byte-range exchange passes through the proxy.

import { CLIP_LOOP_SECONDS } from "./config";

/** Whether playback has reached the end of the looped opening. A clip
 * shorter than the loop ends first and restarts by itself. */
export function clipShouldRestart(currentTime: number): boolean {
  return currentTime >= CLIP_LOOP_SECONDS;
}

/** The request headers a clip fetch sends upstream. Identity encoding
 * keeps the forwarded length true to the bytes sent; fetch asks for it
 * by itself when there is a range. */
export function clipRequestHeaders(range: string | null): HeadersInit {
  return range ? { Range: range } : { "Accept-Encoding": "identity" };
}

/** Whether an upstream clip answer goes to the browser as it is: the
 * whole file, a part of it, or a range it cannot satisfy. */
export function isClipStatus(status: number): boolean {
  return status === 200 || status === 206 || status === 416;
}

const FORWARDED = ["Content-Length", "Content-Range", "Accept-Ranges"];

/** The response headers the browser gets: the upstream's type and range
 * headers, and nothing else of the upstream's. */
export function clipResponseHeaders(upstream: Headers): Headers {
  const headers = new Headers({
    "Content-Type": upstream.get("Content-Type") ?? "video/mp4",
    "Cache-Control": "no-store",
  });
  for (const name of FORWARDED) {
    const value = upstream.get(name);
    if (value !== null) headers.set(name, value);
  }
  return headers;
}
