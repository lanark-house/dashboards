import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { NotificationReading } from "../../lib/grid/notifications";
import { ScheduleRow } from "./ScheduleRow";

const NOW = new Date("2026-12-25T18:00:00.000Z");

const render = (notifications: NotificationReading[], feedDown = false) =>
  renderToStaticMarkup(
    createElement(ScheduleRow, { notifications, now: NOW, feedDown }),
  );

const reading = (fields: Partial<NotificationReading>): NotificationReading => ({
  title: null,
  text: null,
  app: null,
  receivedAt: "2026-12-25T17:58:00.000Z",
  ...fields,
});

describe("ScheduleRow notifications", () => {
  it("lists each notification's title, text and age in the order given", () => {
    const html = render([
      reading({ title: "First", text: "Body", app: "org.example.app" }),
      reading({ title: "Second" }),
    ]);
    expect(html).toMatch(/First.*2m ago.*Body.*Second/);
    expect(html).not.toContain("org.example.app");
    expect(html).not.toContain("No notifications yet");
  });

  it("heads an untitled notification with its app, or else its text once", () => {
    expect(render([reading({ app: "org.example.app", text: "Body" })])).toMatch(
      /org\.example\.app.*Body/,
    );
    expect(render([reading({ text: "Body" })]).match(/Body/g)).toHaveLength(1);
  });

  it("says so when there are none, and when the source is down", () => {
    expect(render([])).toContain("No notifications yet");
    expect(render([], true)).toContain("Home Assistant did not answer");
    expect(render([])).not.toContain("<li ");
  });
});
