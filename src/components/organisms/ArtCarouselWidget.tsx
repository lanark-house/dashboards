"use client";

import React, { useEffect, useState } from "react";

import type { ArtworkPlacardCopy } from "../../lib/artwork/assign";
import type { PhotoEntry } from "../../lib/photos/catalog";
import { ArtPlacard } from "../molecules/ArtPlacard";
import { useArtworkAssignment } from "../providers/ArtworkProvider";

/** The gallery's botanical series exists as a placard: the plates
 * are not in the collection yet, so the series is carried as text —
 * honestly labelled — alongside the real Froggy plates. */
export const BOTANICAL_PLACARD: ArtworkPlacardCopy = {
  title: "Botanical Series No. 4",
  series: "Gallery Plate · Pending",
  note: "The botanical plates are still being prepared for the wall; this placard holds their place in the series.",
};

type Slide =
  | { kind: "artwork"; entry: PhotoEntry }
  | { kind: "placard"; placard: ArtworkPlacardCopy };

const ROTATE_MS = 12_000;

/**
 * The gallery plate: a slow carousel over the Froggy plates the
 * render-cycle assignment gave this slot — never a plate the hero
 * or a photo frame is already showing — closing with the Botanical
 * Series placard. When the pool cannot cover the slot, the placard
 * is the only slide.
 */
export const ArtCarouselWidget: React.FC = () => {
  const assignment = useArtworkAssignment("art-carousel");
  const [index, setIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(new Set());

  const entries =
    assignment?.kind === "artwork"
      ? assignment.entries.filter((entry) => !failedIds.has(entry.id))
      : [];
  const slides: Slide[] = [
    ...entries.map((entry): Slide => ({ kind: "artwork", entry })),
    { kind: "placard", placard: BOTANICAL_PLACARD },
  ];

  useEffect(() => {
    if (slides.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      ROTATE_MS,
    );
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[index % slides.length];

  return (
    <div
      data-testid="art-carousel"
      className="plate-mat relative flex h-full w-full flex-col justify-between overflow-hidden rounded-plate bg-surface-card p-3"
    >
      <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-plate shadow-inner">
        {current.kind === "artwork" ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={current.entry.id}
            src={current.entry.src}
            alt={current.entry.title}
            loading="lazy"
            onError={() =>
              setFailedIds((prev) => new Set(prev).add(current.entry.id))
            }
            className="art-plate-media absolute inset-0 block h-full w-full object-cover"
          />
        ) : (
          <ArtPlacard
            {...current.placard}
            className="absolute inset-0"
          />
        )}
      </div>

      <div className="flex items-center justify-between px-1 pt-2">
        <div>
          <h4 className="font-serif-display text-base font-semibold tracking-wide text-ink-primary">
            {current.kind === "artwork"
              ? current.entry.title
              : current.placard.title}
          </h4>
          <p className="font-sans text-xs uppercase tracking-wider text-ink-muted">
            {current.kind === "artwork"
              ? current.entry.series
              : current.placard.series}
          </p>
        </div>
        <div className="flex gap-1.5">
          {slides.map((slide, i) => (
            <div
              key={slide.kind === "artwork" ? slide.entry.id : "placard"}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === index % slides.length
                  ? "w-5 bg-pastel-terracotta"
                  : "w-1.5 bg-pastel-frog-deep/40"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
