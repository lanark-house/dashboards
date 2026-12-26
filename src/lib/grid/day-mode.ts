// The grid's day mode follows the sun, as Home Assistant reports it:
// day is `sun.sun` in state `above_horizon`, and everything else — a
// sun below the horizon, a missing or unavailable entity, no data at
// all — is night. Nothing is guessed from the clock.

export interface SunReading {
  aboveHorizon: boolean;
}

export function readSun(entity: { state: string } | undefined): SunReading {
  return { aboveHorizon: entity?.state === "above_horizon" };
}

/** Whether the grid shows its day palette for this data. */
export function isDay(data: { sun?: SunReading } | null): boolean {
  return data?.sun?.aboveHorizon === true;
}
