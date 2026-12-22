"use client";

import React, { useEffect, useRef, useState } from "react";

import {
  parseIframeProps,
  type IframeProps,
} from "../../lib/widgets/iframe";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";
import { Spinner } from "../atoms/Spinner";

/** How long the frame gets to produce a load event before the tile
 * gives up and rests on its placard. */
const LOAD_TIMEOUT_MS = 10_000;

/** The fixed layout viewport the embedded page renders into. The
 * frame is scaled to fit this viewport inside the tile, so the
 * page lays out once at a phone-shaped size and never scrolls or
 * reflows to the tile's own dimensions. */
const VIEWPORT_WIDTH = 480;
const VIEWPORT_HEIGHT = 640;

interface IframeWidgetProps {
  /** The page to embed; must be an https URL. Supplied by the
   * composition item's props, never hardcoded per page. */
  src?: unknown;
  /** Accessible name for the frame, also from the item's props. */
  title?: unknown;
}

const IframeFrame: React.FC<IframeProps> = ({ src, title }) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loadedRef.current) setFailed(true);
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setScale(
        Math.min(
          rect.width / VIEWPORT_WIDTH,
          rect.height / VIEWPORT_HEIGHT,
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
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
      <div
        ref={viewportRef}
        className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-surface-canvas"
      >
        <iframe
          src={src}
          title={title}
          sandbox="allow-scripts allow-same-origin"
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => {
            loadedRef.current = true;
            setLoaded(true);
          }}
          onError={() => setFailed(true)}
          className="absolute left-1/2 top-0 block border-0"
          style={{
            width: VIEWPORT_WIDTH,
            height: VIEWPORT_HEIGHT,
            transform: `translateX(-50%) scale(${scale})`,
            transformOrigin: "top center",
            visibility: loaded ? "visible" : "hidden",
          }}
        />
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-canvas">
            <Spinner />
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * A general-purpose embedded page, matted like the neighbouring
 * art plates. The page renders into a fixed phone-shaped viewport
 * that is scaled to fit the tile and clipped by the mat, so the
 * embedded layout arrives complete — never scrolled, never
 * cropped mid-panel — and a plain surface with a spinner covers
 * the tile until the page's load event, so nothing shifts or
 * flashes while it loads. The sandbox grants scripts and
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
