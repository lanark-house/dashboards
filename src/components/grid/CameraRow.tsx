"use client";

import React, {
  useEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import type { CameraReading } from "../../lib/home-assistant";
import { frigateTileView, type PersonEvent } from "../../lib/grid/camera-mode";
import { clipShouldRestart } from "../../lib/grid/clip";
import {
  CLIP_RETRY_MS,
  FRIGATE_EVENT_POLL_MS,
  FRIGATE_TILES,
  TRAFFIC_STILL_MS,
  TRAFFIC_TILES,
  type TrafficTileConfig,
} from "../../lib/grid/config";
import { formatTimePM, relativeAge } from "../../lib/grid/format";
import { loadEnvelope } from "../../lib/grid/polled-feed";
import {
  EMPTY_STILL,
  isHeld,
  nextStillDelay,
  stampSrc,
  stillFrames,
  stillPhase,
  stillReducer,
} from "../../lib/grid/still";
import { GridCardBoundary } from "./GridCardBoundary";
import { UnconfiguredState } from "./UnconfiguredState";

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function useDocumentHidden(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  );
}

/**
 * One tile's still: the frames to mount and the state behind them.
 * Every attempt is a freshly stamped source — see `nextStillDelay` for
 * the cadence — so a tile always finds its way back. A paused still
 * starts no new attempts. Nothing mounts before hydration, when a frame
 * could finish or fail without its handlers.
 */
function useStill(base: string, refreshMs: number, paused = false) {
  const [stamp, setStamp] = useState<number | null>(null);
  const [state, dispatch] = useReducer(stillReducer, EMPTY_STILL);
  const src = stamp !== null ? stampSrc(base, stamp) : null;
  const phase = stillPhase(state, src);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(
      () => {
        const at = Date.now();
        // An attempt that never answered counts as a failed one.
        if (src && phase === "loading") dispatch({ type: "failed", src, at });
        setStamp(at);
      },
      nextStillDelay(phase, stamp, refreshMs, Date.now()),
    );
    return () => clearTimeout(timer);
  }, [src, stamp, phase, refreshMs, paused]);

  return { state, dispatch, frames: stillFrames(state, src) };
}

const StillFrames: React.FC<{
  still: ReturnType<typeof useStill>;
  name: string;
  alt: string;
}> = ({ still: { state, dispatch, frames }, name, alt }) => (
  <>
    {frames.map((src) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={src}
        className="camera-still"
        style={{ opacity: src === state.shown?.src ? 1 : 0 }}
        src={src}
        // Decoded with the paint that reveals it, so a swap never flashes.
        decoding="sync"
        alt={src === state.shown?.src ? alt : ""}
        onLoad={() => dispatch({ type: "loaded", src, at: Date.now() })}
        onError={() => dispatch({ type: "failed", src, at: Date.now() })}
      />
    ))}
    {!state.shown && state.failedSrc && (
      <UnconfiguredState
        title="Still unavailable"
        line={`${name} did not answer.`}
      />
    )}
  </>
);

/**
 * An event's clip, looping its opening seconds over the snapshot. It
 * stays invisible until it is actually playing and again once it fails,
 * so the snapshot beneath is what shows whenever the clip cannot; a
 * failed clip is tried again.
 */
const EventClip: React.FC<{ src: string; label: string }> = ({
  src,
  label,
}) => {
  const ref = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"loading" | "playing" | "failed">(
    "loading",
  );
  const failed = status === "failed";

  // The source is attached here so that leaving detaches it, which ends
  // the download with the clip.
  useEffect(() => {
    const video = ref.current;
    if (!video || failed) return;
    video.src = src;
    return () => {
      video.removeAttribute("src");
      video.load();
    };
  }, [src, failed]);

  useEffect(() => {
    if (!failed) return;
    const timer = setTimeout(() => setStatus("loading"), CLIP_RETRY_MS);
    return () => clearTimeout(timer);
  }, [failed]);

  return (
    <video
      ref={ref}
      className="camera-still camera-clip"
      style={{ opacity: status === "playing" ? 1 : 0 }}
      aria-label={label}
      aria-hidden={status !== "playing"}
      autoPlay
      loop
      muted
      playsInline
      onPlaying={() => setStatus("playing")}
      onError={() => setStatus("failed")}
      onTimeUpdate={({ currentTarget: video }) => {
        if (clipShouldRestart(video.currentTime)) video.currentTime = 0;
      }}
    />
  );
};

const TileShell: React.FC<{
  column: number;
  name: string;
  pill: React.ReactNode;
  children: React.ReactNode;
}> = ({ column, name, pill, children }) => (
  <div
    className="camera-tile"
    style={{ gridColumn: `${column} / span 3`, gridRow: 3 }}
  >
    {children}
    <div className="camera-scrim">
      <span className="truncate text-[13px] font-semibold">{name}</span>
      {pill}
    </div>
  </div>
);

const FrigateTile: React.FC<{
  column: number;
  entityId: string;
  reading: CameraReading | undefined;
  now: Date;
}> = ({ column, entityId, reading, now }) => {
  const [event, setEvent] = useState<PersonEvent | null>(null);
  const name = reading?.name ?? "Camera";

  // Poll Frigate (via the server route) for the latest person
  // event. A failed poll keeps the last one, which ages out to the
  // live still on its own.
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const latest = await loadEnvelope<PersonEvent>(
          `/api/cameras/frigate/${entityId}/event`,
        );
        if (!cancelled && latest) setEvent(latest);
      } catch {
        // Keep the last event; the next poll retries.
      }
    };
    void poll();
    const timer = setInterval(() => void poll(), FRIGATE_EVENT_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [entityId]);

  const view = frigateTileView(entityId, event, now.getTime());
  const hidden = useDocumentHidden();
  const still = useStill(
    view.stillUrl,
    view.stillMs,
    hidden && view.mode === "live",
  );
  const { shown } = still.state;

  let pill: React.ReactNode = (
    <span className="grid-pill grid-pill--muted">No signal</span>
  );
  if (shown && isHeld(still.state)) {
    // The held frame is no longer live, so it says when it was.
    pill = (
      <span className="grid-pill grid-pill--lavender">
        As of {formatTimePM(new Date(shown.at).toISOString())}
      </span>
    );
  } else if (reading?.personActive) {
    pill = <span className="grid-pill grid-pill--frog">Person detected</span>;
  } else if (reading?.motionActive) {
    pill = <span className="grid-pill grid-pill--sky">Motion</span>;
  } else if (reading) {
    const age = relativeAge(reading.personLastChanged, now);
    const recent =
      reading.personLastChanged &&
      now.getTime() - new Date(reading.personLastChanged).getTime() <
        3 * 60 * 60_000;
    pill = (
      <span className="grid-pill grid-pill--muted">
        {recent && age ? `Person ${age} ago` : "Quiet"}
      </span>
    );
  }

  return (
    <TileShell column={column} name={name} pill={pill}>
      <StillFrames still={still} name={name} alt={`${name} latest still`} />
      {view.clipUrl && (
        <EventClip
          key={view.clipUrl}
          src={view.clipUrl}
          label={`${name} person event clip`}
        />
      )}
    </TileShell>
  );
};

const TrafficTile: React.FC<{
  column: number;
  tile: TrafficTileConfig;
}> = ({ column, tile }) => {
  const still = useStill(tile.url, TRAFFIC_STILL_MS);
  const { shown, failedSrc } = still.state;

  return (
    <TileShell
      column={column}
      name={tile.label}
      pill={
        <span className="grid-pill grid-pill--muted">
          {shown
            ? `Updated ${formatTimePM(new Date(shown.at).toISOString())}`
            : failedSrc
              ? "No signal"
              : "Loading"}
        </span>
      }
    >
      <StillFrames
        still={still}
        name={tile.label}
        alt={`${tile.label} traffic still`}
      />
    </TileShell>
  );
};

/**
 * Row 3: live vision. Two Frigate tiles — a person event's
 * clip while that event is fresh, otherwise a 1 Hz live still
 * (proxied from Home Assistant, token server-side) — and two
 * public traffic stills. The split is configuration — see
 * lib/grid/config.ts.
 */
export const CameraRow: React.FC<{
  cameras: CameraReading[];
  now: Date;
}> = ({ cameras, now }) => {
  const byEntity = new Map(cameras.map((c) => [c.entityId, c]));
  return (
    <>
      {FRIGATE_TILES.map((tile, i) => (
        <GridCardBoundary
          key={tile.entityId}
          name="Camera"
          style={{ gridColumn: `${1 + i * 3} / span 3`, gridRow: 3 }}
        >
          <FrigateTile
            column={1 + i * 3}
            entityId={tile.entityId}
            reading={byEntity.get(tile.entityId)}
            now={now}
          />
        </GridCardBoundary>
      ))}
      {TRAFFIC_TILES.map((tile, i) => (
        <GridCardBoundary
          key={tile.id}
          name={tile.label}
          style={{ gridColumn: `${7 + i * 3} / span 3`, gridRow: 3 }}
        >
          <TrafficTile column={7 + i * 3} tile={tile} />
        </GridCardBoundary>
      ))}
    </>
  );
};
