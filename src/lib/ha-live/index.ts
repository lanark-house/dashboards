// The process-wide live connection to Home Assistant. It opens on
// first use and then maintains itself; while it is not current, or no
// credentials are configured, getLiveStates returns null and callers
// read over REST.

import { processSingleton } from "../process-singleton";
import type { HaState } from "./entity-store";
import { HaSocketClient } from "./socket-client";
import { undiciTransport } from "./transport";

export type { HaState } from "./entity-store";

type ChangeListener = (entityIds: string[]) => void;

const listeners = () =>
  processSingleton("ha-live-listeners", () => new Set<ChangeListener>());

export function getLiveStates(): HaState[] | null {
  const baseUrl = process.env.HOME_ASSISTANT_URL;
  const token = process.env.HOME_ASSISTANT_TOKEN;
  if (!baseUrl || !token) return null;

  return processSingleton("ha-live-client", () => {
    const client = new HaSocketClient({
      open: undiciTransport(
        baseUrl,
        process.env.HOME_ASSISTANT_TLS_SERVERNAME,
      ),
      token,
      onChange: (entityIds) => {
        for (const listener of listeners()) listener(entityIds);
      },
    });
    client.start();
    return client;
  }).states();
}

/** Calls back with the ids of entities as they change. */
export function onLiveChange(listener: ChangeListener): () => void {
  listeners().add(listener);
  return () => listeners().delete(listener);
}
