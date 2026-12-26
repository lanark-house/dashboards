// The recovery rules for a camera still: the last frame that loaded
// stays up while each new one loads, and a failed refresh keeps that
// frame and tries again.

import { STILL_HELD_MS, STILL_RETRY_MS, STILL_TIMEOUT_MS } from "./config";

export interface StillState {
  /** The last frame that loaded, and when. */
  shown: { src: string; at: number } | null;
  /** The source whose load failed, until a newer one succeeds. */
  failedSrc: string | null;
  /** When that load failed. */
  failedAt: number | null;
}

export const EMPTY_STILL: StillState = {
  shown: null,
  failedSrc: null,
  failedAt: null,
};

export type StillEvent =
  | { type: "loaded"; src: string; at: number }
  | { type: "failed"; src: string; at: number };

export function stillReducer(state: StillState, event: StillEvent): StillState {
  if (event.type === "loaded") {
    return {
      shown: { src: event.src, at: event.at },
      failedSrc: null,
      failedAt: null,
    };
  }
  return { ...state, failedSrc: event.src, failedAt: event.at };
}

/** Whether the frame on show has outlived its refreshes and should say
 * when it was taken. One missed 1 Hz refresh does not count. */
export function isHeld(state: StillState): boolean {
  return (
    state.shown !== null &&
    state.failedAt !== null &&
    state.failedAt - state.shown.at >= STILL_HELD_MS
  );
}

export type StillPhase = "loading" | "loaded" | "failed";

/** Where the current attempt stands. */
export function stillPhase(state: StillState, src: string | null): StillPhase {
  if (src !== null && state.failedSrc === src) return "failed";
  return src !== null && state.shown?.src === src ? "loaded" : "loading";
}

/**
 * How long to wait before the next attempt. The cadence runs from the
 * start of the last attempt, and a failure retries after at most
 * STILL_RETRY_MS. An attempt still loading is left to finish for up to
 * STILL_TIMEOUT_MS, because replacing it cancels it: a camera slower
 * than its cadence would otherwise never show a frame.
 */
export function nextStillDelay(
  phase: StillPhase,
  startedAt: number | null,
  refreshMs: number,
  now: number,
): number {
  if (startedAt === null) return 0;
  if (phase === "failed") return Math.min(refreshMs, STILL_RETRY_MS);
  const wait =
    phase === "loading" ? Math.max(refreshMs, STILL_TIMEOUT_MS) : refreshMs;
  return Math.max(0, startedAt + wait - now);
}

/** The frames to mount: the one on show, and the one loading over it
 * unless it already failed. Rendered keyed by source, so a frame is
 * promoted without being fetched again. */
export function stillFrames(state: StillState, src: string | null): string[] {
  const frames = state.shown ? [state.shown.src] : [];
  if (src && src !== state.failedSrc && !frames.includes(src)) frames.push(src);
  return frames;
}

/** Adds the refresh stamp that makes each attempt a new request. */
export function stampSrc(base: string, stamp: number): string {
  return `${base}${base.includes("?") ? "&" : "?"}t=${stamp}`;
}
