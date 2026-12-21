import { promises as fs } from "node:fs";

export type AlertSeverity = "critical" | "warning" | "info";

export interface UrgentAlert {
  id: string;
  title: string;
  detail?: string;
  severity: AlertSeverity;
  source?: string;
  /** Higher wins. Derived from severity unless given explicitly. */
  priority: number;
  createdAt: string;
  expiresAt: string;
}

export interface NewAlert {
  id?: string;
  title: string;
  detail?: string;
  severity: AlertSeverity;
  source?: string;
  priority?: number;
  ttlSeconds: number;
}

const SEVERITY_PRIORITY: Record<AlertSeverity, number> = {
  critical: 3,
  warning: 2,
  info: 1,
};

export function isValidSeverity(value: unknown): value is AlertSeverity {
  return value === "critical" || value === "warning" || value === "info";
}

/**
 * In-memory urgent alert store with optional JSON file persistence
 * (ALERTS_STORE_PATH). The singleton hangs off globalThis so every
 * route module in the standalone server shares one store. All reads
 * prune expired alerts first; ordering is priority descending, then
 * oldest first.
 */
export class AlertStore {
  private alerts = new Map<string, UrgentAlert>();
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
          const alert = item as UrgentAlert;
          if (alert && typeof alert.id === "string") {
            this.alerts.set(alert.id, alert);
          }
        }
      }
    } catch {
      // A missing or unreadable store file starts empty.
    }
  }

  private async persist(): Promise<void> {
    if (this.filePath === null) return;
    const data = JSON.stringify([...this.alerts.values()], null, 2);
    await fs.writeFile(this.filePath, data, "utf8").catch(() => undefined);
  }

  private prune(now: number): void {
    for (const [id, alert] of this.alerts) {
      if (Date.parse(alert.expiresAt) <= now) this.alerts.delete(id);
    }
  }

  async list(now: number = Date.now()): Promise<UrgentAlert[]> {
    await this.load();
    this.prune(now);
    return [...this.alerts.values()].sort(
      (a, b) =>
        b.priority - a.priority ||
        Date.parse(a.createdAt) - Date.parse(b.createdAt),
    );
  }

  async push(input: NewAlert, now: number = Date.now()): Promise<UrgentAlert> {
    await this.load();
    this.prune(now);
    const alert: UrgentAlert = {
      id: input.id ?? `alert-${now}-${this.alerts.size + 1}`,
      title: input.title,
      detail: input.detail,
      severity: input.severity,
      source: input.source,
      priority: input.priority ?? SEVERITY_PRIORITY[input.severity],
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + input.ttlSeconds * 1000).toISOString(),
    };
    this.alerts.set(alert.id, alert);
    await this.persist();
    return alert;
  }

  async remove(id: string): Promise<boolean> {
    await this.load();
    const existed = this.alerts.delete(id);
    if (existed) await this.persist();
    return existed;
  }

  async clear(): Promise<void> {
    await this.load();
    this.alerts.clear();
    await this.persist();
  }
}

const globalStore = globalThis as unknown as {
  __dashboardsAlertStore?: AlertStore;
};

export function getAlertStore(): AlertStore {
  if (!globalStore.__dashboardsAlertStore) {
    globalStore.__dashboardsAlertStore = new AlertStore(
      process.env.ALERTS_STORE_PATH ?? null,
    );
  }
  return globalStore.__dashboardsAlertStore;
}
