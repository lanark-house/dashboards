import { describe, expect, it, vi } from "vitest";

import type { HaState } from "../ha-live";
import {
  appendNotification,
  createNotificationFeed,
  NOTIFICATION_LOG_SIZE,
  toReading,
  type NotificationEntry,
} from "./notifications";

const ENTITY = "sensor.test_last_notification";
const AT = "2026-12-25T18:00:00.000Z";

const sensor = (
  state: string,
  attributes: Record<string, unknown> = {},
): HaState => ({
  entity_id: ENTITY,
  state,
  attributes,
  last_changed: "2026-12-25T17:00:00.000Z",
  last_updated: AT,
});

const logOf = (...entities: HaState[]) =>
  entities.reduce<NotificationEntry[]>(appendNotification, []);

describe("appendNotification", () => {
  it("stores the state and attributes verbatim, at Home Assistant's time", () => {
    const attributes = { "android.title": " A ", nested: { list: [1, null] } };
    expect(logOf(sensor("hello", attributes))).toEqual([
      { receivedAt: AT, state: "hello", attributes },
    ]);
  });

  it("ignores unknown, unavailable and empty states", () => {
    expect(
      logOf(
        sensor("unknown", { "android.title": "A" }),
        sensor("unavailable"),
        sensor(""),
        sensor("  ", { "android.title": " ", friendly_name: "Phone" }),
      ),
    ).toEqual([]);
  });

  it("keeps a notification whose content is only in its attributes", () => {
    expect(logOf(sensor("", { "android.title": "A" }))).toHaveLength(1);
  });

  it("folds consecutive repeats, whatever their attribute order", () => {
    expect(
      logOf(
        sensor("a", { x: 1, y: [2] }),
        sensor("a", { y: [2], x: 1 }),
        sensor("unavailable"),
        sensor("a", { x: 1, y: [2] }),
      ),
    ).toHaveLength(1);
  });

  it("logs changed attributes, and a repeat after something else", () => {
    const log = logOf(
      sensor("a", { x: 1 }),
      sensor("a", { x: 2 }),
      sensor("b"),
      sensor("a", { x: 2 }),
    );
    expect(log.map((entry) => entry.state)).toEqual(["a", "b", "a", "a"]);
  });

  it("holds the newest twelve, newest first", () => {
    const log = logOf(
      ...Array.from({ length: 15 }, (_, index) => sensor(`n${index}`)),
    );
    expect(NOTIFICATION_LOG_SIZE).toBe(12);
    expect(log.map((entry) => entry.state)).toEqual(
      Array.from({ length: 12 }, (_, index) => `n${14 - index}`),
    );
  });
});

describe("toReading", () => {
  const read = (state: string, attributes: Record<string, unknown>) =>
    toReading({ receivedAt: AT, state, attributes });

  it("reads the Android extras", () => {
    expect(
      read("state", {
        "android.title": "Title",
        "android.text": "Text",
        package: "org.example.app",
        friendly_name: "Phone Last Notification",
      }),
    ).toEqual({
      title: "Title",
      text: "Text",
      app: "org.example.app",
      receivedAt: AT,
    });
  });

  it("reads plain title and message attributes in any case", () => {
    expect(read("state", { Title: "Title", message: "Text" })).toMatchObject({
      title: "Title",
      text: "Text",
      app: null,
    });
  });

  it("falls back to the state for missing or unusable attributes", () => {
    expect(
      read("state", { "android.title": null, text: { spans: [] }, other: "x" }),
    ).toMatchObject({ title: null, text: "state", app: null });
    expect(read("state", { title: "Title" })).toMatchObject({
      title: "Title",
      text: "state",
    });
  });

  it("does not repeat a state that is the title", () => {
    expect(read("Title", { title: "Title" })).toMatchObject({
      title: "Title",
      text: null,
    });
  });
});

describe("createNotificationFeed", () => {
  const setup = (initial: HaState[] | null) => {
    let states: () => HaState[] | null = () => initial;
    let listener: (entityIds: string[]) => void = () => {};
    const feed = createNotificationFeed({
      entityId: ENTITY,
      onChange: (callback) => {
        listener = callback;
      },
      states: () => states(),
    });
    return {
      texts: () => feed.readings().map((reading) => reading.text),
      change: (next: () => HaState[] | null, entityId = ENTITY) => {
        states = next;
        listener([entityId]);
      },
    };
  };

  it("captures what the sensor holds, then each change to it", () => {
    const { texts, change } = setup([sensor("a")]);
    expect(texts()).toEqual(["a"]);
    change(() => [sensor("b")]);
    change(() => [sensor("c")], "light.other");
    expect(texts()).toEqual(["b", "a"]);
  });

  it("holds the log while the connection is down or the sensor is gone", () => {
    const { texts, change } = setup(null);
    expect(texts()).toEqual([]);
    change(() => [sensor("a")]);
    change(() => null);
    change(() => []);
    expect(texts()).toEqual(["a"]);
  });

  it("never throws when a capture fails", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { texts, change } = setup(null);
    change(() => {
      throw new Error("broken");
    });
    expect(texts()).toEqual([]);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
