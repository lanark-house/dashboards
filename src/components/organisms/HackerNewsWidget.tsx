"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { Badge } from "../atoms/Badge";
import {
  formatAge,
  type HackerNewsData,
} from "../../lib/hacker-news";

const POLL_MS = 300_000;
const SHOWN = 5;

/**
 * Hacker News top stories, via /api/hacker-news. Recreates the
 * Tidbyt community Hacker News app on the Frame: the front page's
 * ranked titles with their points, comment counts, and ages, from
 * the public Hacker News API (no key). When the API does not
 * answer, the card rests on the degraded placard rather than
 * inventing headlines.
 */
export const HackerNewsWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<HackerNewsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowSeconds, setNowSeconds] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/hacker-news");
        const json = await res.json();
        if (!cancelled && json.data) {
          setNowSeconds(Math.floor(Date.now() / 1000));
          setData(json.data);
        }
      } catch {
        // Keep the last known data; the next poll retries.
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const degraded = !loading && data === null;
  const shown = data ? data.stories.slice(0, SHOWN) : [];

  return (
    <StandardWidget
      title="Hacker News"
      size={size}
      loading={loading}
      degraded={degraded}
      degradedStatus="Front page paused"
      icon={<DashboardIcon name="hacker-news" size="md" className="text-pastel-peach" />}
    >
      {data ? (
        <div className="flex flex-col justify-center gap-1 p-1 overflow-hidden">
          <div className="flex items-baseline gap-2">
            <span className="font-serif-display text-4xl font-semibold tabular-nums text-ink-primary">
              {data.stories[0]?.score ?? "—"}
            </span>
            <span className="font-sans text-xs text-ink-muted">
              points on the #1 story
            </span>
            <Badge label="Top stories" variant="neutral" />
          </div>
          <ul className="flex flex-col">
            {shown.map((story, index) => (
              <li
                key={story.id}
                className="flex items-baseline justify-between gap-2 py-0.5"
              >
                <span className="truncate font-sans text-xs text-ink-primary">
                  <span className="tabular-nums text-ink-muted">
                    {index + 1}.{" "}
                  </span>
                  {story.title}
                </span>
                <span className="shrink-0 font-sans text-xs tabular-nums text-ink-muted">
                  {story.score ?? "—"} pts
                  {story.comments !== null ? ` · ${story.comments} comments` : ""}
                  {` · ${formatAge(story.time, nowSeconds)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </StandardWidget>
  );
};
