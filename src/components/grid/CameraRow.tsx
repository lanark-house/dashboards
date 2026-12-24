"use client";

import React, { useEffect, useRef, useState } from "react";

import type { CameraReading } from "../../lib/home-assistant";
import { frigateTileMode } from "../../lib/grid/camera-mode";
import {
  FRIGATE_EVENT_POLL_MS,
  FRIGATE_STILL_MS,
  FRIGATE_TILES,
  TRAFFIC_STILL_MS,
  TRAFFIC_TILES,
  type TrafficTileConfig,
} from "../../lib/grid/config";
import { formatTimePM, relativeAge } from "../../lib/grid/format";
import { UnconfiguredState } from "./UnconfiguredState";

function useStamp(intervalMs: number): number {
  const [stamp, setStamp] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStamp(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return stamp;
}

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
  reading: CameraReading | undefined;
  now: Date;
}> = ({ column, reading, now }) => {
  const stamp = useStamp(FRIGATE_STILL_MS);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [event, setEvent] = useState<{
    eventId: string;
    startTime: string;
  } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const entityId = reading?.entityId;
  const name = reading?.name ?? "Camera";

  // Poll Frigate (via the server route) for the latest person
  // event. Any failure just leaves the tile on its live still.
  useEffect(() => {
    if (!entityId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const response = await fetch(`/api/cameras/frigate/${entityId}/event`);
        const payload = (await response.json()) as {
          status?: string;
          data?: { eventId: string; startTime: string } | null;
        };
        if (!cancelled) {
          setEvent(payload.status === "success" ? (payload.data ?? null) : null);
        }
      } catch {
        if (!cancelled) setEvent(null);
      }
    };
    void poll();
    const timer = setInterval(() => void poll(), FRIGATE_EVENT_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [entityId]);

  const mode = frigateTileMode(event?.startTime ?? null, now.getTime());
  const src =
    entityId && mode === "event" && event
      ? `/api/cameras/frigate/${entityId}/event/snapshot?event=${event.eventId}`
      : entityId
        ? `/api/cameras/frigate/${entityId}?t=${stamp}`
        : null;

  // Failure is recorded against the source that failed, so a new
  // source (an event snapshot, or the next live still) renders
  // fresh instead of inheriting an earlier failure.
  const failed = src !== null && failedSrc === src;

  // A still that finished (or failed) before hydration never
  // fires its React handlers; reconcile from the element itself.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth === 0) setFailedSrc(src);
  }, [src]);

  let pill: React.ReactNode = (
    <span className="grid-pill grid-pill--muted">No signal</span>
  );
  if (reading?.personActive) {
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
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          className="camera-still"
          src={src}
          alt={`${name} latest still`}
          onError={() => setFailedSrc(src)}
          onLoad={() => setFailedSrc(null)}
        />
      ) : (
        <UnconfiguredState
          title="Still unavailable"
          line={`${name} did not answer.`}
        />
      )}
    </TileShell>
  );
};

const TrafficTile: React.FC<{
  column: number;
  tile: TrafficTileConfig;
}> = ({ column, tile }) => {
  const stamp = useStamp(TRAFFIC_STILL_MS);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const separator = tile.url.includes("?") ? "&" : "?";

  // Same pre-hydration reconciliation as the Frigate tile.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setUpdatedAt((prev) => prev ?? new Date());
    } else if (img?.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  return (
    <TileShell
      column={column}
      name={tile.label}
      pill={
        <span className="grid-pill grid-pill--muted">
          {updatedAt
            ? `Updated ${formatTimePM(updatedAt.toISOString())}`
            : "Loading"}
        </span>
      }
    >
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          className="camera-still"
          src={`${tile.url}${separator}t=${stamp}`}
          alt={`${tile.label} traffic still`}
          onError={() => setFailed(true)}
          onLoad={() => {
            setFailed(false);
            setUpdatedAt(new Date());
          }}
        />
      ) : (
        <UnconfiguredState
          title="Still unavailable"
          line={`${tile.label} did not answer.`}
        />
      )}
    </TileShell>
  );
};

/**
 * Row 3: live vision. Two Frigate tiles — a person event's
 * snapshot while that event is fresh, otherwise a live still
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
        <FrigateTile
          key={tile.entityId}
          column={1 + i * 3}
          reading={byEntity.get(tile.entityId)}
          now={now}
        />
      ))}
      {TRAFFIC_TILES.map((tile, i) => (
        <TrafficTile
          key={tile.id}
          column={7 + i * 3}
          tile={tile}
        />
      ))}
    </>
  );
};
