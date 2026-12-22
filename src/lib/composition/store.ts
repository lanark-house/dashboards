import { promises as fs } from "node:fs";

import type { CompositionItem } from "../masonry/types";

/**
 * The stored composition override: the widget set an agent last
 * swapped in through POST /api/widgets/composition. In-memory with
 * optional JSON file persistence (COMPOSITION_STORE_PATH), following
 * the same singleton pattern as the alerts and ephemeral stores.
 * A null composition means no override: the page renders the
 * default composition from config.
 */
export class CompositionStore {
  private items: CompositionItem[] | null = null;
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
        this.items = parsed as CompositionItem[];
      }
    } catch {
      // A missing or unreadable store file means no override.
    }
  }

  private async persist(): Promise<void> {
    if (this.filePath === null) return;
    const data = JSON.stringify(this.items, null, 2);
    await fs.writeFile(this.filePath, data, "utf8").catch(() => undefined);
  }

  async get(): Promise<CompositionItem[] | null> {
    await this.load();
    return this.items;
  }

  async set(items: CompositionItem[]): Promise<CompositionItem[]> {
    await this.load();
    this.items = items;
    await this.persist();
    return items;
  }

  async clear(): Promise<void> {
    await this.load();
    this.items = null;
    await this.persist();
  }
}

const globalStore = globalThis as unknown as {
  __dashboardsCompositionStore?: CompositionStore;
};

export function getCompositionStore(): CompositionStore {
  if (!globalStore.__dashboardsCompositionStore) {
    globalStore.__dashboardsCompositionStore = new CompositionStore(
      process.env.COMPOSITION_STORE_PATH ?? null,
    );
  }
  return globalStore.__dashboardsCompositionStore;
}
