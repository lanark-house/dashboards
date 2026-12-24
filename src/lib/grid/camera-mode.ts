import { FRIGATE_EVENT_MAX_AGE_MS } from "./config";

/**
 * What a Frigate tile shows: the latest person event's snapshot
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
