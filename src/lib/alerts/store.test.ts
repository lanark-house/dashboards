import { describe, expect, it } from "vitest";

import { AlertStore } from "./store";

const T0 = Date.parse("2026-12-21T12:00:00.000Z");

describe("AlertStore", () => {
  it("sorts by priority descending, then oldest first", async () => {
    const store = new AlertStore(null);
    await store.push(
      { title: "Info thing", severity: "info", ttlSeconds: 600 },
      T0,
    );
    await store.push(
      { title: "Critical thing", severity: "critical", ttlSeconds: 600 },
      T0 + 1000,
    );
    await store.push(
      { title: "Warning thing", severity: "warning", ttlSeconds: 600 },
      T0 + 2000,
    );

    const titles = (await store.list(T0 + 3000)).map((a) => a.title);
    expect(titles).toEqual(["Critical thing", "Warning thing", "Info thing"]);
  });

  it("honours an explicit priority over the severity default", async () => {
    const store = new AlertStore(null);
    await store.push(
      { title: "Critical", severity: "critical", ttlSeconds: 600 },
      T0,
    );
    await store.push(
      {
        title: "Boosted info",
        severity: "info",
        priority: 99,
        ttlSeconds: 600,
      },
      T0 + 1000,
    );

    const titles = (await store.list(T0 + 2000)).map((a) => a.title);
    expect(titles).toEqual(["Boosted info", "Critical"]);
  });

  it("expires alerts after ttlSeconds", async () => {
    const store = new AlertStore(null);
    await store.push(
      { title: "Short lived", severity: "warning", ttlSeconds: 30 },
      T0,
    );

    expect(await store.list(T0 + 29_000)).toHaveLength(1);
    expect(await store.list(T0 + 31_000)).toHaveLength(0);
  });

  it("replaces an alert pushed with the same id", async () => {
    const store = new AlertStore(null);
    await store.push(
      { id: "leak", title: "Leak", severity: "critical", ttlSeconds: 600 },
      T0,
    );
    await store.push(
      {
        id: "leak",
        title: "Leak worsening",
        severity: "critical",
        ttlSeconds: 600,
      },
      T0 + 1000,
    );

    const alerts = await store.list(T0 + 2000);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].title).toBe("Leak worsening");
  });

  it("removes one alert by id and clears the rest on demand", async () => {
    const store = new AlertStore(null);
    await store.push(
      { id: "a", title: "A", severity: "info", ttlSeconds: 600 },
      T0,
    );
    await store.push(
      { id: "b", title: "B", severity: "info", ttlSeconds: 600 },
      T0,
    );

    expect(await store.remove("a")).toBe(true);
    expect(await store.remove("a")).toBe(false);
    expect((await store.list(T0)).map((x) => x.id)).toEqual(["b"]);

    await store.clear();
    expect(await store.list(T0)).toEqual([]);
  });
});
