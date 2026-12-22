import React from "react";

import type { ArtworkPlacardCopy } from "../../lib/artwork/assign";
import { DashboardIcon } from "../atoms/DashboardIcon";

interface ArtPlacardProps extends ArtworkPlacardCopy {
  className?: string;
  /** Set false when the surrounding card already carries the title
   * and series in its own header, so the placard renders only its
   * icon and note and no label appears twice on the card. */
  heading?: boolean;
}

/**
 * A typographic editorial placard: the honest stand-in for a plate
 * the collection does not have yet. It carries the series name and
 * says plainly that the plate is pending — it never imitates an
 * image.
 */
export const ArtPlacard: React.FC<ArtPlacardProps> = ({
  title,
  series,
  note,
  className = "",
  heading = true,
}) => {
  return (
    <div
      data-testid="art-placard"
      className={`flex flex-col items-center justify-center gap-2 bg-surface-mat px-5 py-4 text-center ${className}`}
    >
      <DashboardIcon name="art" size="sm" className="text-pastel-frog-deep" />
      {heading && (
        <>
          <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {series}
          </span>
          <span className="font-serif-display text-xl font-semibold leading-snug text-ink-primary">
            {title}
          </span>
          <span className="h-px w-10 bg-border-hairline" aria-hidden="true" />
        </>
      )}
      <p className="max-w-[26ch] font-serif-body text-sm italic leading-snug text-ink-muted">
        {note}
      </p>
    </div>
  );
};
