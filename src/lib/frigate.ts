/**
 * Server-side Frigate client for the grid's camera tiles.
 *
 * Reads `FRIGATE_URL` (the in-cluster Frigate service, plain
 * configuration — no credential is involved on the internal
 * service). When the variable is unset or Frigate does not
 * answer, every call returns null and the tiles fall back to
 * live stills through Home Assistant.
 */

export interface FrigatePersonEvent {
  id: string;
  /** ISO timestamp of the event's start. */
  startTime: string;
}

interface FrigateEventPayload {
  id?: unknown;
  camera?: unknown;
  start_time?: unknown;
}

function frigateUrl(): string | null {
  const url = process.env.FRIGATE_URL;
  return url ? url.replace(/\/+$/, "") : null;
}

async function frigateFetch(path: string): Promise<Response | null> {
  const base = frigateUrl();
  if (!base) return null;
  try {
    const response = await fetch(`${base}${path}`, {
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok ? response : null;
  } catch {
    return null;
  }
}

function parseEvent(payload: FrigateEventPayload | null): FrigatePersonEvent | null {
  if (!payload || typeof payload.id !== "string") return null;
  if (typeof payload.start_time !== "number") return null;
  return {
    id: payload.id,
    startTime: new Date(payload.start_time * 1000).toISOString(),
  };
}

/** The most recent person event with a snapshot for one camera. */
export async function getLatestPersonEvent(
  cameraName: string,
): Promise<FrigatePersonEvent | null> {
  const query = new URLSearchParams({
    camera: cameraName,
    label: "person",
    limit: "1",
    has_snapshot: "1",
  });
  const response = await frigateFetch(`/api/events?${query}`);
  if (!response) return null;
  try {
    const payload = (await response.json()) as FrigateEventPayload[];
    return parseEvent(Array.isArray(payload) ? (payload[0] ?? null) : null);
  } catch {
    return null;
  }
}

/** One event by id, with the camera it belongs to. */
export async function getEvent(
  eventId: string,
): Promise<{ event: FrigatePersonEvent; camera: string } | null> {
  const response = await frigateFetch(
    `/api/events/${encodeURIComponent(eventId)}`,
  );
  if (!response) return null;
  try {
    const payload = (await response.json()) as FrigateEventPayload;
    const event = parseEvent(payload);
    if (!event || typeof payload.camera !== "string") return null;
    return { event, camera: payload.camera };
  } catch {
    return null;
  }
}

/** The recorded snapshot image for one event. */
export async function fetchEventSnapshot(
  eventId: string,
): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const response = await frigateFetch(
    `/api/events/${encodeURIComponent(eventId)}/snapshot.jpg`,
  );
  if (!response) return null;
  return {
    body: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") ?? "image/jpeg",
  };
}
