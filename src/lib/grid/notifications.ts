// The rolling log of phone notifications. The companion app's sensor
// only ever holds the latest one, so each is captured as it arrives.
// The log lives in memory: a restarted server starts it again from
// whatever notification the sensor currently holds.

import { isDeepStrictEqual } from "node:util";

import type { HaState } from "../ha-live";

export const NOTIFICATION_LOG_SIZE = 12;

/** A notification exactly as the sensor reported it. */
export interface NotificationEntry {
  receivedAt: string;
  state: string;
  attributes: Record<string, unknown>;
}

/** A notification as the feed shows it; absent fields are null. */
export interface NotificationReading {
  title: string | null;
  text: string | null;
  /** The source app's name, or its package id when that is all there is. */
  app: string | null;
  receivedAt: string;
}

// Attribute names in order of preference, compared in lower case and
// without the "android." prefix the platform puts on its own extras.
const TITLE_KEYS = ["title", "title.big"];
const TEXT_KEYS = ["text", "message", "bigtext", "body"];
const APP_KEYS = ["app_name", "app", "package", "package_name"];

function firstText(
  attributes: Record<string, unknown>,
  keys: string[],
): string | null {
  const byKey = new Map(
    Object.entries(attributes).map(([key, value]) => [
      key.toLowerCase().replace(/^android\./, ""),
      value,
    ]),
  );
  for (const key of keys) {
    const value = byKey.get(key);
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

/** Title and text come from the attributes; the state string stands
 * in for a missing text unless it only repeats the title. */
export function toReading(entry: NotificationEntry): NotificationReading {
  const title = firstText(entry.attributes, TITLE_KEYS);
  const state = entry.state.trim() || null;
  return {
    title,
    text:
      firstText(entry.attributes, TEXT_KEYS) ??
      (state === title ? null : state),
    app: firstText(entry.attributes, APP_KEYS),
    receivedAt: entry.receivedAt,
  };
}

/** The log with this sensor state added, or the same log when the
 * state is not a new notification. Newest first. */
export function appendNotification(
  log: NotificationEntry[],
  entity: HaState,
): NotificationEntry[] {
  if (entity.state === "unknown" || entity.state === "unavailable") return log;
  const entry: NotificationEntry = {
    // Home Assistant's own time: after a reconnect the sensor may be
    // reporting a notification that arrived long ago.
    receivedAt:
      entity.last_updated ?? entity.last_changed ?? new Date().toISOString(),
    state: entity.state,
    attributes: entity.attributes,
  };
  const { title, text } = toReading(entry);
  if (!title && !text) return log;

  const newest = log[0];
  if (
    newest?.state === entry.state &&
    isDeepStrictEqual(newest.attributes, entry.attributes)
  ) {
    return log;
  }
  return [entry, ...log].slice(0, NOTIFICATION_LOG_SIZE);
}

/**
 * Captures notifications from the live connection for as long as the
 * process runs. While the connection is down nothing arrives and the
 * log simply holds. A failure is logged and never reaches the caller
 * or the connection.
 */
export function createNotificationFeed(options: {
  entityId: string;
  onChange: (listener: (entityIds: string[]) => void) => void;
  states: () => HaState[] | null;
}): { readings: () => NotificationReading[] } {
  let log: NotificationEntry[] = [];

  const capture = () => {
    try {
      const entity = options
        .states()
        ?.find((candidate) => candidate.entity_id === options.entityId);
      if (entity) log = appendNotification(log, entity);
    } catch (error) {
      console.error("notifications: capture failed", error);
    }
  };

  options.onChange((entityIds) => {
    if (entityIds.includes(options.entityId)) capture();
  });
  // The connection may already hold a notification.
  capture();

  return {
    readings: () => {
      try {
        return log.map(toReading);
      } catch (error) {
        console.error("notifications: log could not be read", error);
        return [];
      }
    },
  };
}
