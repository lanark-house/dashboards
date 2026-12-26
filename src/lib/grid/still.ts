// The recovery rules for a camera still: the last frame that loaded
// stays up while each new one loads, and a failed refresh keeps that
// frame and tries again sooner than the normal cadence.

export interface StillState {
  /** The last frame that loaded, and when. */
  shown: { src: string; at: number } | null;
  /** The source whose load failed, until a newer one succeeds. */
  failedSrc: string | null;
}

export const EMPTY_STILL: StillState = { shown: null, failedSrc: null };

export type StillEvent =
  | { type: "loaded"; src: string; at: number }
  | { type: "failed"; src: string };

export function stillReducer(state: StillState, event: StillEvent): StillState {
  if (event.type === "loaded") {
    return { shown: { src: event.src, at: event.at }, failedSrc: null };
  }
  return { ...state, failedSrc: event.src };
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
