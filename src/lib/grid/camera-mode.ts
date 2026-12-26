import {
  FRIGATE_EVENT_MAX_AGE_MS,
  FRIGATE_LIVE_MS,
  FRIGATE_SNAPSHOT_MS,
} from "./config";

export interface PersonEvent {
  eventId: string;
  startTime: string;
}

export interface FrigateTileView {
  mode: "event" | "live";
  /** The still's route, and how often it refreshes. */
  stillUrl: string;
  stillMs: number;
  /** The clip that plays over the still; null in live mode. */
  clipUrl: string | null;
}

/**
 * What a Frigate tile shows: the latest person event
 * while that event is fresh (at most FRIGATE_EVENT_MAX_AGE_MS
 * old), otherwise the camera's live still.
 */
export function frigateTileMode(
  eventStartTime: string | null,
  nowMs: number,
): "event" | "live" {
  if (!eventStartTime) return "live";
  const age = nowMs - new Date(eventStartTime).getTime();
  return age >= 0 && age <= FRIGATE_EVENT_MAX_AGE_MS ? "event" : "live";
}

/** The sources behind a Frigate tile in its current mode. */
export function frigateTileView(
  entityId: string,
  event: PersonEvent | null,
  nowMs: number,
): FrigateTileView {
  const base = `/api/cameras/frigate/${entityId}`;
  if (event && frigateTileMode(event.startTime, nowMs) === "event") {
    const query = `?event=${encodeURIComponent(event.eventId)}`;
    return {
      mode: "event",
      stillUrl: `${base}/event/snapshot${query}`,
      stillMs: FRIGATE_SNAPSHOT_MS,
      clipUrl: `${base}/event/clip${query}`,
    };
  }
  return {
    mode: "live",
    stillUrl: base,
    stillMs: FRIGATE_LIVE_MS,
    clipUrl: null,
  };
}
