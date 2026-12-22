import { describe, expect, it } from "vitest";

import { isHttpsUrl, parseIframeProps, validateIframeProps } from "./iframe";

describe("isHttpsUrl", () => {
  it("accepts https URLs", () => {
    expect(isHttpsUrl("https://m.xkcd.com/")).toBe(true);
    expect(isHttpsUrl("https://example.com/path?q=1#frag")).toBe(true);
  });

  it("rejects http and every other scheme", () => {
    expect(isHttpsUrl("http://m.xkcd.com/")).toBe(false);
    expect(isHttpsUrl("ftp://example.com/")).toBe(false);
    expect(isHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsUrl("data:text/html,<p>hi</p>")).toBe(false);
  });

  it("rejects non-URLs and non-strings", () => {
    expect(isHttpsUrl("not a url")).toBe(false);
    expect(isHttpsUrl("")).toBe(false);
    expect(isHttpsUrl(undefined)).toBe(false);
    expect(isHttpsUrl(null)).toBe(false);
    expect(isHttpsUrl(42)).toBe(false);
  });
});

describe("validateIframeProps", () => {
  it("accepts an https src with a title", () => {
    expect(
      validateIframeProps({ src: "https://m.xkcd.com/", title: "xkcd" }),
    ).toEqual([]);
  });

  it("requires props at all", () => {
    const errors = validateIframeProps(undefined);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("requires props");
  });

  it("rejects a plain-http src", () => {
    const errors = validateIframeProps({
      src: "http://m.xkcd.com/",
      title: "xkcd",
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("https URL");
  });

  it("rejects a missing or empty title", () => {
    expect(
      validateIframeProps({ src: "https://m.xkcd.com/" }),
    ).toHaveLength(1);
    expect(
      validateIframeProps({ src: "https://m.xkcd.com/", title: "  " }),
    ).toHaveLength(1);
  });

  it("names every problem at once", () => {
    expect(validateIframeProps({ src: "http://example.com/" })).toHaveLength(
      2,
    );
  });
});

describe("parseIframeProps", () => {
  it("returns the configuration for valid props", () => {
    expect(
      parseIframeProps({ src: "https://m.xkcd.com/", title: "xkcd" }),
    ).toEqual({ src: "https://m.xkcd.com/", title: "xkcd" });
  });

  it("returns null for anything unrenderable", () => {
    expect(parseIframeProps(undefined)).toBeNull();
    expect(
      parseIframeProps({ src: "http://m.xkcd.com/", title: "xkcd" }),
    ).toBeNull();
    expect(parseIframeProps({ src: "https://m.xkcd.com/" })).toBeNull();
  });
});
