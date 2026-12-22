import { describe, expect, it } from "vitest";
import {
  formatAge,
  parseHackerNews,
  parseStory,
} from "./hacker-news";

const ITEMS = [
  {
    id: 101,
    type: "story",
    title: "A story with a link",
    score: 520,
    descendants: 144,
    by: "hoodied",
    time: 1000,
    url: "https://example.com/post",
  },
  {
    id: 102,
    type: "story",
    title: "Ask HN: a text post",
    score: 12,
    descendants: 3,
    by: "asker",
    time: 2000,
  },
  { id: 103, type: "comment", text: "not a story" },
  { id: 104, type: "story", title: "Deleted", deleted: true },
  { id: 105, type: "story", title: "" },
  null,
];

describe("parseStory", () => {
  it("keeps the story's own URL when it has one", () => {
    expect(parseStory(ITEMS[0])?.url).toBe("https://example.com/post");
  });
  it("falls back to the HN item page for text posts", () => {
    expect(parseStory(ITEMS[1])?.url).toBe(
      "https://news.ycombinator.com/item?id=102",
    );
  });
  it("rejects comments, deleted stories and title-less items", () => {
    expect(parseStory(ITEMS[2])).toBeNull();
    expect(parseStory(ITEMS[3])).toBeNull();
    expect(parseStory(ITEMS[4])).toBeNull();
    expect(parseStory(null)).toBeNull();
  });
});

describe("parseHackerNews", () => {
  it("keeps ranking order and summarises", () => {
    const data = parseHackerNews(ITEMS);
    expect(data?.total).toBe(2);
    expect(data?.stories.map((s) => s.id)).toEqual([101, 102]);
    expect(data?.topScore).toBe(520);
  });
  it("returns null when nothing is a live story", () => {
    expect(parseHackerNews([ITEMS[2], ITEMS[3]])).toBeNull();
    expect(parseHackerNews("nope")).toBeNull();
    expect(parseHackerNews([])).toBeNull();
  });
});

describe("formatAge", () => {
  it("formats minutes, hours and days", () => {
    expect(formatAge(1000, 1000 + 30 * 60)).toBe("30m");
    expect(formatAge(1000, 1000 + 3 * 3600)).toBe("3h");
    expect(formatAge(1000, 1000 + 2 * 86400)).toBe("2d");
  });
  it("reads a missing timestamp as a dash", () => {
    expect(formatAge(null, 5000)).toBe("—");
  });
});
