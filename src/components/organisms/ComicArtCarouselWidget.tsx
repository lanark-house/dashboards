"use client";

import React, { useEffect, useState } from "react";

import type { ArtworkPlacardCopy } from "../../lib/artwork/assign";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { ArtPlacard } from "../molecules/ArtPlacard";
import { useArtworkAssignment } from "../providers/ArtworkProvider";

/** What the comic slot carries until a feed supplies real panels:
 * a labelled placard, never drawn stand-ins. */
export const COMIC_PLACARD: ArtworkPlacardCopy = {
  title: "r/comics — Weekly Highlight",
  series: "Comic Mat",
  note: "The weekly comic has not arrived yet; its mat is ready and waiting.",
};

const ROTATE_MS = 15_000;

/**
 * The comic mat: real feed imagery, shown whole with object-contain
 * on the mat when the render-cycle assignment has panels for this
 * slot, rotating slowly between them. With no feed imagery the slot
 * carries its placard.
 */
export const ComicArtCarouselWidget: React.FC = () => {
  const assignment = useArtworkAssignment("comic-art");
  const [index, setIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(new Set());

  const entries =
    assignment?.kind === "artwork"
      ? assignment.entries.filter((entry) => !failedIds.has(entry.id))
      : [];
  const placard =
    assignment?.kind === "placard" ? assignment.placard : COMIC_PLACARD;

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
      ROTATE_MS,
    );
    return () => clearInterval(timer);
  }, [entries.length]);

  const current = entries.length > 0 ? entries[index % entries.length] : null;

  return (
    <div
      data-testid="comic-art"
      className="plate-mat flex h-full w-full flex-col rounded-plate bg-surface-card p-3"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <DashboardIcon name="comic" size="md" className="text-pastel-frog" />
          <span className="font-serif-display text-sm font-semibold text-ink-primary">
            {current ? current.title : placard.title}
          </span>
        </div>
        <span className="font-sans text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          {current ? current.series : placard.series}
        </span>
      </div>

      <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-plate bg-surface-mat shadow-inner">
        {current ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={current.id}
            src={current.src}
            alt={current.title}
            loading="lazy"
            onError={() =>
              setFailedIds((prev) => new Set(prev).add(current.id))
            }
            className="absolute inset-0 block h-full w-full object-contain"
          />
        ) : (
          <ArtPlacard
            {...placard}
            heading={false}
            className="absolute inset-0"
          />
        )}
      </div>
    </div>
  );
};
