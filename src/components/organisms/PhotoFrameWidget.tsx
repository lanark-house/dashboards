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
    <figure
      style={{
        margin: 0,
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        backgroundColor: "var(--surface-card)",
        border: "1px solid var(--surface-border)",
        borderRadius: "0.75rem",
        padding: "0.55rem",
        boxShadow: "0 4px 14px -4px rgba(44, 53, 49, 0.18)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          borderRadius: "0.4rem",
          overflow: "hidden",
          backgroundColor: "var(--surface-canvas)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.id}
          src={photo.src}
          alt={photo.title}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </div>
      <figcaption
        style={{
          paddingTop: "0.45rem",
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <span
          className="font-serif-display"
          style={{
            fontSize: "0.92rem",
            fontWeight: 600,
            color: "var(--ink-primary)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {photo.title}
        </span>
        <span
          style={{
            fontSize: "0.62rem",
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--ink-muted)",
            whiteSpace: "nowrap",
          }}
        >
          {photo.series}
        </span>
      </figcaption>
    </figure>
  );
};
