"use client";

import React, { useEffect, useRef, useState } from "react";

import {
  parseIframeProps,
  type IframeProps,
} from "../../lib/widgets/iframe";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";

/** How long the frame gets to produce a load event before the tile
 * gives up and rests on its placard. */
const LOAD_TIMEOUT_MS = 10_000;

interface IframeWidgetProps {
  /** The page to embed; must be an https URL. Supplied by the
   * composition item's props, never hardcoded per page. */
  src?: unknown;
  /** Accessible name for the frame, also from the item's props. */
  title?: unknown;
}

const IframeFrame: React.FC<IframeProps> = ({ src, title }) => {
  const [failed, setFailed] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loadedRef.current) setFailed(true);
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  if (failed) {
    return (
      <DegradedPlaceholder
        title={title}
        status="Page unavailable"
        className="h-full w-full"
      />
    );
  }

  return (
    <div
      data-testid="iframe-widget"
      className="plate-mat flex h-full w-full flex-col overflow-hidden rounded-plate bg-surface-card p-[0.55rem]"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-surface-canvas">
        <iframe
          src={src}
          title={title}
          sandbox="allow-scripts allow-same-origin"
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => {
            loadedRef.current = true;
          }}
          onError={() => setFailed(true)}
          className="absolute inset-0 block h-full w-full border-0"
        />
      </div>
    </div>
  );
};

/**
 * A general-purpose embedded page, matted like the neighbouring
 * art plates: the frame fills its tile inside the plate mat, with
 * no cropping of the embedded page. The sandbox grants scripts and
 * same-origin (both needed for framed sites to navigate their own
 * pages) and nothing else — no top navigation, popups, or forms.
 * A page that errors, or produces no load event within the timeout,
 * rests on the standard degraded placard instead of a blank tile.
 * The frame remounts when the configured page changes, so load
 * state never leaks from one page to the next.
 */
export const IframeWidget: React.FC<IframeWidgetProps> = ({ src, title }) => {
  const parsed = parseIframeProps(
    typeof src === "string" || typeof title === "string"
      ? { src, title }
      : undefined,
  );

  if (!parsed) {
    return (
      <DegradedPlaceholder
        title="Embedded page"
        status="Page unavailable"
        className="h-full w-full"
      />
    );
  }

  return <IframeFrame key={parsed.src} src={parsed.src} title={parsed.title} />;
};
