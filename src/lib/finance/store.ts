import { promises as fs } from "node:fs";

export interface FinancePayload {
  portfolioValue: number;
  dayChange: number;
  dayChangePercent: number;
  marketStatus: "OPEN" | "OFFLINE";
  sparkline: number[];
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** Validates an unknown payload into a finance payload, or null. */
export function parseFinancePayload(value: unknown): FinancePayload | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (
    !isFiniteNumber(record.portfolioValue) ||
    !isFiniteNumber(record.dayChange) ||
    !isFiniteNumber(record.dayChangePercent) ||
    (record.marketStatus !== "OPEN" && record.marketStatus !== "OFFLINE") ||
    !Array.isArray(record.sparkline) ||
    !record.sparkline.every(isFiniteNumber)
  ) {
    return null;
  }
  return {
    portfolioValue: record.portfolioValue,
    dayChange: record.dayChange,
    dayChangePercent: record.dayChangePercent,
    marketStatus: record.marketStatus,
    sparkline: [...record.sparkline],
  };
}

/**
 * The current finance payload, pushed by an agent or integration via
 * POST /api/finance. There is no built-in payload: until something
 * pushes one, the store is empty and the widget renders its degraded
 * placeholder. The singleton hangs off globalThis so every route
 * module in the standalone server shares one store, with optional
 * JSON file persistence (FINANCE_STORE_PATH).
 */
export class FinanceStore {
  private payload: FinancePayload | null = null;
  private loaded = false;

  constructor(private readonly filePath: string | null) {}

  private async load(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    if (this.filePath === null) return;
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      this.payload = parseFinancePayload(JSON.parse(raw));
    } catch {
      // A missing or unreadable store file starts empty.
    }
  }

  private async persist(): Promise<void> {
    if (this.filePath === null) return;
    await fs
      .writeFile(this.filePath, JSON.stringify(this.payload, null, 2), "utf8")
      .catch(() => undefined);
  }

  async get(): Promise<FinancePayload | null> {
    await this.load();
    return this.payload;
  }

  async set(payload: FinancePayload): Promise<FinancePayload> {
    await this.load();
    this.payload = payload;
    await this.persist();
    return this.payload;
  }

  async clear(): Promise<void> {
    await this.load();
    this.payload = null;
    await this.persist();
  }
}

const globalStore = globalThis as unknown as {
  __dashboardsFinanceStore?: FinanceStore;
};

export function getFinanceStore(): FinanceStore {
  if (!globalStore.__dashboardsFinanceStore) {
    globalStore.__dashboardsFinanceStore = new FinanceStore(
      process.env.FINANCE_STORE_PATH ?? null,
    );
  }
  return globalStore.__dashboardsFinanceStore;
}
