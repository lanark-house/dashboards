import { describe, expect, it } from "vitest";

import {
  aggregateCommunityEvents,
  decodeEntities,
  mergeEvents,
  parseTrumbaRss,
  type CommunityEvent,
} from "./community-events";
import type { CommunityEventSourceConfig } from "./grid/config";

// Midnight at the house on Dec 22, 2026 (America/Edmonton is
// UTC-06:00 year-round in current tzdata).
const NOW = new Date("2026-12-22T06:00:00.000Z");

// A trimmed Trumba RSS payload in the live feed's shape: entity-
// encoded titles, xCal structured fields, one exact duplicate,
// one past event, one item with no venue, one with a broken
// start, one with no title.
const TRUMBA_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
  <channel>
    <title>Feeds Map feeds</title>
    <item>
      <title>Coffee, conversations &#38; community &#8211; Acadia Aquatic &#38; Fitness Centre</title>
      <link>https://www.trumba.com/calendars/map-feeds?eventid=206686540</link>
      <guid isPermaLink="false">http://uid.trumba.com/event/206686540</guid>
      <xCal:location>Acadia Aquatic &amp; Fitness Centre</xCal:location>
      <xCal:dtstart>2026-12-22T19:00:00Z</xCal:dtstart>
      <xCal:dtend>2026-12-22T22:00:00Z</xCal:dtend>
    </item>
    <item>
      <title>Coffee, conversations &#38; community &#8211; Acadia Aquatic &#38; Fitness Centre</title>
      <link>https://www.trumba.com/calendars/map-feeds?eventid=206686540</link>
      <guid isPermaLink="false">http://uid.trumba.com/event/206686540</guid>
      <xCal:location>Acadia Aquatic &amp; Fitness Centre</xCal:location>
      <xCal:dtstart>2026-12-22T19:00:00Z</xCal:dtstart>
      <xCal:dtend>2026-12-22T22:00:00Z</xCal:dtend>
    </item>
    <item>
      <title>Free ice skating</title>
      <link>https://www.trumba.com/calendars/map-feeds?eventid=215659583</link>
      <guid isPermaLink="false">http://uid.trumba.com/event/215659583</guid>
      <xCal:location>Stew Hendry</xCal:location>
      <xCal:dtstart>2026-12-26T19:00:00Z</xCal:dtstart>
      <xCal:dtend>2026-12-26T20:15:00Z</xCal:dtend>
    </item>
    <item>
      <title>Yesterday&#8217;s market</title>
      <link>https://www.trumba.com/calendars/map-feeds?eventid=1</link>
      <xCal:location>City Hall</xCal:location>
      <xCal:dtstart>2026-12-21T17:00:00Z</xCal:dtstart>
      <xCal:dtend>2026-12-21T20:00:00Z</xCal:dtend>
    </item>
    <item>
      <title>Library storytime</title>
      <link>https://www.trumba.com/calendars/map-feeds?eventid=2</link>
      <xCal:dtstart>2026-12-23T16:30:00Z</xCal:dtstart>
    </item>
    <item>
      <title>Broken start</title>
      <xCal:dtstart>not a date</xCal:dtstart>
    </item>
    <item>
      <xCal:dtstart>2026-12-24T19:00:00Z</xCal:dtstart>
    </item>
  </channel>
</rss>`;

const SECOND_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
  <channel>
    <item>
      <title>Evening concert</title>
      <xCal:location>Jack Singer Hall</xCal:location>
      <xCal:dtstart>2026-12-22T20:00:00Z</xCal:dtstart>
      <xCal:dtend>2026-12-22T23:00:00Z</xCal:dtend>
    </item>
  </channel>
</rss>`;

const CALGARY: CommunityEventSourceConfig = {
  id: "calgary-trumba",
  label: "Calgary",
  url: "https://example.test/calgary.rss",
  format: "trumba-rss",
};
const OTHER: CommunityEventSourceConfig = {
  id: "other",
  label: "Other",
  url: "https://example.test/other.rss",
  format: "trumba-rss",
};

function fetchReturning(map: Record<string, string | number>) {
  return async (url: string) => {
    const body = map[url];
    if (body === undefined) throw new Error("network down");
    if (typeof body === "number") {
      return new Response("error", { status: body });
    }
    return new Response(body, { status: 200 });
  };
}

describe("decodeEntities", () => {
  it("decodes named, decimal, and hex references", () => {
    expect(decodeEntities("Coffee &#38; community &#8211; it&#x2019;s")).toBe(
      "Coffee & community – it’s",
    );
    expect(decodeEntities("A &amp; B &lt; C")).toBe("A & B < C");
  });
});

describe("parseTrumbaRss", () => {
  it("normalizes items and decodes their titles", () => {
    const events = parseTrumbaRss(TRUMBA_FIXTURE, "Calgary");
    // Seven items in the fixture: the broken-start and titleless
    // items are dropped; the rest parse, duplicates included
    // (dedupe is the merge step's job).
    expect(events).toHaveLength(5);
    expect(events[0]).toEqual({
      title:
        "Coffee, conversations & community – Acadia Aquatic & Fitness Centre",
      startsAt: "2026-12-22T19:00:00.000Z",
      endsAt: "2026-12-22T22:00:00.000Z",
      location: "Acadia Aquatic & Fitness Centre",
      url: "https://www.trumba.com/calendars/map-feeds?eventid=206686540",
      sourceLabel: "Calgary",
    });
  });

  it("keeps an item with no venue, with a null location", () => {
    const events = parseTrumbaRss(TRUMBA_FIXTURE, "Calgary");
    const storytime = events.find((e) => e.title === "Library storytime");
    expect(storytime?.location).toBeNull();
    expect(storytime?.endsAt).toBeNull();
  });
});

describe("mergeEvents", () => {
  it("drops ended events, dedupes repeats, sorts by start, caps", () => {
    const calgary = parseTrumbaRss(TRUMBA_FIXTURE, "Calgary");
    const other = parseTrumbaRss(SECOND_FIXTURE, "Other");
    const merged = mergeEvents([calgary, other], NOW, 12);
    expect(merged.map((e) => e.title)).toEqual([
      "Coffee, conversations & community – Acadia Aquatic & Fitness Centre",
      "Evening concert",
      "Library storytime",
      "Free ice skating",
    ]);
    expect(mergeEvents([calgary, other], NOW, 2)).toHaveLength(2);
  });

  it("keeps an event that has started but not yet ended", () => {
    const live: CommunityEvent = {
      title: "On now",
      startsAt: "2026-12-22T05:00:00.000Z",
      endsAt: "2026-12-22T08:00:00.000Z",
      location: null,
      url: null,
      sourceLabel: "Calgary",
    };
    expect(mergeEvents([[live]], NOW, 12)).toHaveLength(1);
  });
});

describe("aggregateCommunityEvents", () => {
  it("merges every source and reports each source ok", async () => {
    const result = await aggregateCommunityEvents([CALGARY, OTHER], {
      now: NOW,
      fetchImpl: fetchReturning({
        [CALGARY.url]: TRUMBA_FIXTURE,
        [OTHER.url]: SECOND_FIXTURE,
      }),
    });
    expect(result?.sources).toEqual([
      { id: "calgary-trumba", label: "Calgary", ok: true },
      { id: "other", label: "Other", ok: true },
    ]);
    expect(result?.events).toHaveLength(4);
    expect(result?.events[1].sourceLabel).toBe("Other");
  });

  it("degrades to the surviving source when one fails", async () => {
    const result = await aggregateCommunityEvents([CALGARY, OTHER], {
      now: NOW,
      fetchImpl: fetchReturning({ [OTHER.url]: SECOND_FIXTURE }),
    });
    expect(result?.sources).toEqual([
      { id: "calgary-trumba", label: "Calgary", ok: false },
      { id: "other", label: "Other", ok: true },
    ]);
    expect(result?.events.map((e) => e.title)).toEqual(["Evening concert"]);
  });

  it("returns null when every source fails", async () => {
    const result = await aggregateCommunityEvents([CALGARY, OTHER], {
      now: NOW,
      fetchImpl: fetchReturning({ [OTHER.url]: 500 }),
    });
    expect(result).toBeNull();
  });
});
