import { describe, expect, it } from "vitest";

import {
  clipRequestHeaders,
  clipResponseHeaders,
  clipShouldRestart,
  isClipStatus,
} from "./clip";

describe("clipShouldRestart", () => {
  it("loops the first five seconds", () => {
    expect(clipShouldRestart(0)).toBe(false);
    expect(clipShouldRestart(4.99)).toBe(false);
    expect(clipShouldRestart(5)).toBe(true);
    expect(clipShouldRestart(5.2)).toBe(true);
  });
});

describe("clip range forwarding", () => {
  it("sends the browser's range upstream only when there is one", () => {
    expect(new Headers(clipRequestHeaders("bytes=0-99")).get("range")).toBe(
      "bytes=0-99",
    );
    const whole = new Headers(clipRequestHeaders(null));
    expect(whole.has("range")).toBe(false);
    expect(whole.get("accept-encoding")).toBe("identity");
  });

  it("passes whole, partial and unsatisfiable answers through", () => {
    expect([200, 206, 416].every(isClipStatus)).toBe(true);
    expect([204, 302, 400, 404, 500].some(isClipStatus)).toBe(false);
  });

  it("forwards the range headers and drops the rest", () => {
    const headers = clipResponseHeaders(
      new Headers({
        "Content-Type": "video/mp4",
        "Content-Length": "100",
        "Content-Range": "bytes 0-99/1000",
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=31536000",
        "Set-Cookie": "a=b",
      }),
    );
    expect(Object.fromEntries(headers)).toEqual({
      "content-type": "video/mp4",
      "content-length": "100",
      "content-range": "bytes 0-99/1000",
      "accept-ranges": "bytes",
      "cache-control": "no-store",
    });
  });

  it("claims no range support the upstream did not state", () => {
    const headers = clipResponseHeaders(new Headers());
    expect(headers.has("accept-ranges")).toBe(false);
    expect(headers.has("content-length")).toBe(false);
    expect(headers.get("content-type")).toBe("video/mp4");
  });
});
