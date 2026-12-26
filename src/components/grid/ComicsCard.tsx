"use client";

import React, { useEffect, useRef, useState } from "react";

import { IframeWidget } from "../organisms/IframeWidget";
import { GlassCard, GlassChip } from "./GlassCard";

/** The framed page renders at this fixed viewport and is scaled
 * into the mat, so it never scrolls internally or clips. */
const VIEWPORT = { width: 480, height: 640 };

/**
 * Row 5: the comics showcase. One header line, then the adaptive
 * mat — the xkcd embed scaled to the largest size that fits the
 * mat whole, centred on the dark neutral ground.
 */
export const ComicsCard: React.FC = () => {
  const matRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  // The embed mounts only after hydration: an iframe that
  // finishes loading before React attaches its onLoad handler is
  // reported as a failed page, so the load starts after mount.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const availableWidth = rect.width - 12;
      const availableHeight = rect.height - 12;
      setScale(
        Math.min(
          availableWidth / VIEWPORT.width,
          availableHeight / VIEWPORT.height,
        ),
      );
    });
    observer.observe(mat);
    return () => observer.disconnect();
  }, []);

  return (
    <GlassCard
      className="flex flex-col"
      style={{ gridColumn: "1 / -1", gridRow: 5 }}
      aria-label="Comics"
    >
      <header className="flex items-baseline justify-between pb-2">
        <span className="text-[15px] font-semibold">r/comics</span>
        <span className="text-[12px] font-medium text-[var(--grid-ink-muted)]">
          m.xkcd.com
        </span>
      </header>
      <GlassChip className="comic-mat" ref={matRef}>
        {mounted ? (
          <div
            style={{
              width: VIEWPORT.width,
              height: VIEWPORT.height,
              flex: "none",
              transform: `scale(${scale})`,
            }}
          >
            <IframeWidget src="https://m.xkcd.com/" title="xkcd" />
          </div>
        ) : null}
      </GlassChip>
    </GlassCard>
  );
};
