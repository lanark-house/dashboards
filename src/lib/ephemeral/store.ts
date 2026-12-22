import { promises as fs } from "node:fs";

import {
  parseEphemeralWidget,
  type EphemeralWidget,
} from "./widget";

/**
 * In-memory ephemeral widget store with optional JSON file
 * persistence (EPHEMERAL_STORE_PATH). The singleton hangs off
 * globalThis so every route module in the standalone server shares
 * one store. All reads prune expired widgets first; ordering is
 * oldest first, which is also dynamic-zone placement order.
 */
export class EphemeralWidgetStore {
  private widgets = new Map<string, EphemeralWidget>();
  private loaded = false;

  constructor(private readonly filePath: string | null) {}

  private async load(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    if (this.filePath === null) return;
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          // Parse against the epoch so a stored widget is never
          // rejected for its expiry here; list() prunes it instead.
          const result = parseEphemeralWidget(item, 0);
          if ("widget" in result) {
            this.widgets.set(result.widget.id, result.widget);
          }
        }
      }
    } catch {
      // A missing or unreadable store file starts empty.
    }
  }

  private async persist(): Promise<void> {
    if (this.filePath === null) return;
    const data = JSON.stringify([...this.widgets.values()], null, 2);
    await fs.writeFile(this.filePath, data, "utf8").catch(() => undefined);
  }

  private prune(now: number): void {
    for (const [id, widget] of this.widgets) {
      if (Date.parse(widget.expiresAt) <= now) this.widgets.delete(id);
    }
  }

  async list(now: number = Date.now()): Promise<EphemeralWidget[]> {
    await this.load();
    this.prune(now);
    return [...this.widgets.values()].sort(
      (a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        a.id.localeCompare(b.id),
    );
  }

  async push(
    widget: EphemeralWidget,
    now: number = Date.now(),
  ): Promise<EphemeralWidget> {
    await this.load();
    this.prune(now);
    this.widgets.set(widget.id, widget);
    await this.persist();
    return widget;
  }

  async remove(id: string): Promise<boolean> {
    await this.load();
    const existed = this.widgets.delete(id);
    if (existed) await this.persist();
    return existed;
  }

  async clear(): Promise<void> {
    await this.load();
    this.widgets.clear();
    await this.persist();
  }
}

const globalStore = globalThis as unknown as {
  __dashboardsEphemeralWidgetStore?: EphemeralWidgetStore;
};

export function getEphemeralWidgetStore(): EphemeralWidgetStore {
  if (!globalStore.__dashboardsEphemeralWidgetStore) {
    globalStore.__dashboardsEphemeralWidgetStore = new EphemeralWidgetStore(
      process.env.EPHEMERAL_STORE_PATH ?? null,
    );
  }
  return globalStore.__dashboardsEphemeralWidgetStore;
}
