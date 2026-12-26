"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  parseIframeProps,
  type IframeProps,
} from "../../lib/widgets/iframe";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";
import { Spinner } from "../atoms/Spinner";

/** How long the frame gets to produce a load event before the tile
 * gives up and rests on its placard. */
const LOAD_TIMEOUT_MS = 10_000;

/** How long a failed frame rests before the page is tried again. */
const RETRY_MS = 60_000;

interface IframeWidgetProps {
  /** The page to embed; must be an https URL. Supplied by the
   * composition item's props, never hardcoded per page. */
  src?: unknown;
  /** Accessible name for the frame, also from the item's props. */
  title?: unknown;
}

const IframeFrame: React.FC<IframeProps & { onRetry: () => void }> = ({
  src,
  title,
  onRetry,
}) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loadedRef.current) setFailed(true);
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!failed) return;
    const timer = setTimeout(onRetry, RETRY_MS);
    return () => clearTimeout(timer);
  }, [failed, onRetry]);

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
      className="relative h-full w-full overflow-hidden rounded-plate bg-surface-canvas"
    >
      <iframe
        src={src}
        title={title}
        sandbox="allow-scripts allow-same-origin"
        loading="lazy"
        referrerPolicy="no-referrer"
        scrolling="no"
        onLoad={() => {
          loadedRef.current = true;
          setLoaded(true);
        }}
        onError={() => setFailed(true)}
        className="absolute inset-0 block h-full w-full border-0"
      />
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-canvas">
          <Spinner className="h-5 w-5 text-pastel-terracotta" />
        </div>
      )}
    </div>
  );
};

/**
 * A general-purpose embedded page. The frame fills its tile
 * edge-to-edge — no mat, no padding, no scrolling: the wrapper
 * clips whatever the page renders beyond the tile, and the frame
 * itself is marked non-scrolling so no scrollbar shows. Until the
 * page produces a load event the tile rests on a plain loading
 * surface. The sandbox grants scripts and same-origin (both needed
 * for framed sites to navigate their own pages) and nothing else —
 * no top navigation, popups, or forms. A page that errors, or
 * produces no load event within the timeout, rests on the standard
 * degraded placard instead of a blank tile, and is tried again a
 * minute later. The frame remounts
 * when the configured page changes, so load state never leaks from
 * one page to the next.
 */
export const IframeWidget: React.FC<IframeWidgetProps> = ({ src, title }) => {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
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

  return (
    <IframeFrame
      key={`${attempt}:${parsed.src}`}
      src={parsed.src}
      title={parsed.title}
      onRetry={retry}
    />
  );
};
