// The header's phone pill, mapped from the Home Assistant companion
// app's battery sensors.

export interface PhoneReading {
  /** Battery level in percent. */
  level: number;
  /** Whether the phone is on a charger (a full phone still is). */
  charging: boolean;
}

const ON_CHARGER: Record<string, boolean> = {
  charging: true,
  full: true,
  discharging: false,
  not_charging: false,
};

/**
 * The phone's battery from its level and state sensors, or null
 * unless both report a real value: "unavailable" and "unknown" are
 * never read as a level or as "not charging".
 */
export function phoneReading(
  levelEntity: { state: string } | undefined,
  stateEntity: { state: string } | undefined,
): PhoneReading | null {
  if (!levelEntity || !stateEntity) return null;
  const level = Number.parseFloat(levelEntity.state);
  const charging = ON_CHARGER[stateEntity.state];
  if (!Number.isFinite(level) || charging === undefined) return null;
  return { level, charging };
}
