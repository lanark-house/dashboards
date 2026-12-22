"use client";

import React, { useEffect, useState } from "react";
import type { PhotoEntry } from "../../lib/photos/catalog";

interface PhotoFrameWidgetProps {
  photos: PhotoEntry[];
  /** Staggers the starting photo and rotation phase per tile. */
  seed?: number;
  rotateMs?: number;
}

const DEFAULT_ROTATE_MS = 45_000;

/**
 * A matted photo frame for backfill tiles: the current photograph
 * fills the frame with object-cover, crossfades to the next on a slow
 * rotation, and carries its title and series in a caption strip.
 * Rotation pauses for reduced-motion viewers.
 */
export const PhotoFrameWidget: React.FC<PhotoFrameWidgetProps> = ({
  photos,
  seed = 0,
  rotateMs = DEFAULT_ROTATE_MS,
}) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (photos.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % photos.length),
      rotateMs,
    );
    return () => clearInterval(timer);
  }, [photos.length, rotateMs]);

  if (photos.length === 0) return null;
  const photo = photos[(seed + index) % photos.length];

  return (
    <figure className="plate-mat m-0 box-border flex h-full w-full flex-col overflow-hidden rounded-plate bg-surface-card p-[0.55rem]">
      <div className="min-h-0 flex-1 overflow-hidden rounded-sm bg-surface-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.id}
          src={photo.src}
          alt={photo.title}
          className="block h-full w-full object-cover"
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
