"use client";

import React, { useEffect, useState } from "react";

import type { ArtworkPlacardCopy } from "../../lib/artwork/assign";
import type { PhotoEntry } from "../../lib/photos/catalog";
import { ArtPlacard } from "../molecules/ArtPlacard";
import { useArtworkAssignment } from "../providers/ArtworkProvider";

interface PhotoFrameWidgetProps {
  /** The render-cycle slot this frame was assigned under (its
   * placement key). The artwork assignment guarantees the plates
   * this frame rotates through are not on screen anywhere else. */
  slotId: string;
  rotateMs?: number;
}

const DEFAULT_ROTATE_MS = 45_000;

const RESTING_PLACARD: ArtworkPlacardCopy = {
  title: "The Frame Rests",
  series: "Gallery Placard",
  note: "This frame carries its placard until a plate is free.",
};

const PhotoFramePlacard: React.FC<{
  slotId: string;
  placard: ArtworkPlacardCopy;
}> = ({ slotId, placard }) => (
  <figure
    data-testid="photo-frame"
    data-slot-id={slotId}
    className="plate-mat m-0 box-border flex h-full w-full flex-col overflow-hidden rounded-plate bg-surface-card p-[0.55rem]"
  >
    <ArtPlacard {...placard} className="min-h-0 flex-1 rounded-sm" />
  </figure>
);

const PhotoFrameSlides: React.FC<{
  slotId: string;
  entries: PhotoEntry[];
  placard: ArtworkPlacardCopy;
  rotateMs: number;
}> = ({ slotId, entries, placard, rotateMs }) => {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (entries.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % entries.length),
      rotateMs,
    );
    return () => clearInterval(timer);
  }, [entries.length, rotateMs]);

  if (failed) {
    return <PhotoFramePlacard slotId={slotId} placard={placard} />;
  }

  const photo = entries[index % entries.length];

  return (
    <figure
      data-testid="photo-frame"
      data-slot-id={slotId}
      data-artwork-id={photo.id}
      className="plate-mat m-0 box-border flex h-full w-full flex-col overflow-hidden rounded-plate bg-surface-card p-[0.55rem]"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-surface-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.id}
          src={photo.src}
          alt={photo.title}
          loading="lazy"
          onError={() => setFailed(true)}
          className="art-plate-media absolute inset-0 block h-full w-full object-cover"
        />
      </div>
      <figcaption className="flex items-baseline justify-between gap-3 pt-[0.45rem]">
        <span className="font-serif-display truncate text-[0.92rem] font-semibold text-ink-primary">
          {photo.title}
        </span>
        <span className="font-sans whitespace-nowrap text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
          {photo.series}
        </span>
      </figcaption>
    </figure>
  );
};

/**
 * A matted photo frame for fill tiles. It shows only the artworks
 * the render-cycle assignment gave its slot, crossfading between
 * them on a slow rotation; a slot the pool could not cover — or an
 * image that fails to load — carries the typographic placard
 * instead. Rotation pauses for reduced-motion viewers.
 */
export const PhotoFrameWidget: React.FC<PhotoFrameWidgetProps> = ({
  slotId,
  rotateMs = DEFAULT_ROTATE_MS,
}) => {
  const assignment = useArtworkAssignment(slotId);

  if (assignment?.kind !== "artwork" || assignment.entries.length === 0) {
    const placard =
      assignment?.kind === "placard" ? assignment.placard : RESTING_PLACARD;
    return <PhotoFramePlacard slotId={slotId} placard={placard} />;
  }

  return (
    <PhotoFrameSlides
      key={assignment.entries.map((entry) => entry.id).join("|")}
      slotId={slotId}
      entries={assignment.entries}
      placard={RESTING_PLACARD}
      rotateMs={rotateMs}
    />
  );
};
