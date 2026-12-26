// The server's live picture of Home Assistant, built from the
// compressed events of the `subscribe_entities` websocket command:
// `a` adds whole entities, `c` patches changed ones, `r` removes.

/** An entity in the shape GET /api/states reports it. */
export interface HaState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed?: string;
  /** Also moves when only the attributes change. */
  last_updated?: string;
}

interface CompressedState {
  /** state */
  s?: string;
  /** attributes: all of them in `a`, only the changed ones in `c` */
  a?: Record<string, unknown>;
  /** last_changed, epoch seconds */
  lc?: number;
  /** last_updated, epoch seconds; sent only when it differs from lc */
  lu?: number;
}

export interface EntitiesEvent {
  a?: Record<string, CompressedState>;
  c?: Record<string, { "+"?: CompressedState; "-"?: { a?: string[] } }>;
  r?: string[];
}

const toIso = (seconds: number | undefined): string | undefined =>
  seconds === undefined ? undefined : new Date(seconds * 1000).toISOString();

export class EntityStore {
  private entities = new Map<string, HaState>();

  clear(): void {
    this.entities.clear();
  }

  list(): HaState[] {
    return [...this.entities.values()];
  }

  /** Applies one event and returns the ids it touched. */
  apply(event: EntitiesEvent): string[] {
    const touched: string[] = [];
    for (const [id, added] of Object.entries(event.a ?? {})) {
      this.entities.set(id, {
        entity_id: id,
        state: added.s ?? "unknown",
        attributes: added.a ?? {},
        last_changed: toIso(added.lc),
        last_updated: toIso(added.lu ?? added.lc),
      });
      touched.push(id);
    }
    for (const [id, diff] of Object.entries(event.c ?? {})) {
      const current = this.entities.get(id);
      if (!current) continue;
      const attributes = { ...current.attributes, ...diff["+"]?.a };
      for (const name of diff["-"]?.a ?? []) delete attributes[name];
      this.entities.set(id, {
        entity_id: id,
        state: diff["+"]?.s ?? current.state,
        attributes,
        last_changed: toIso(diff["+"]?.lc) ?? current.last_changed,
        last_updated:
          toIso(diff["+"]?.lu ?? diff["+"]?.lc) ?? current.last_updated,
      });
      touched.push(id);
    }
    for (const id of event.r ?? []) {
      if (this.entities.delete(id)) touched.push(id);
    }
    return touched;
  }
}
