"use client";

import React, { useEffect, useState } from "react";

import type { CommunityEventsData } from "../../lib/community-events";
import {
  COMMUNITY_EVENTS_DISPLAY,
  COMMUNITY_EVENTS_POLL_MS,
} from "../../lib/grid/config";
import { formatEventWhen, formatTimePM } from "../../lib/grid/format";
import { UnconfiguredState } from "./UnconfiguredState";

/**
 * Row 4, right: community events from the aggregated feed
 * (/api/community-events). The sources are Calgary's, and the
 * card says so — the geography on screen is the feed's, not the
 * house's. Loading, an unreachable feed, and an empty feed all
 * rest on the calm unconfigured state; no event is ever invented.
 */
export const CommunityEventsCard: React.FC = () => {
  // undefined = first read still in flight; null = feed down.
  const [data, setData] = useState<CommunityEventsData | null | undefined>(
    undefined,
  );

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/community-events");
        const json = (await res.json()) as {
          status: string;
          data: CommunityEventsData | null;
        };
        if (!cancelled) {
          setData(json.status === "success" ? json.data : null);
        }
      } catch {
        if (!cancelled) setData(null);
      }
    };
    void poll();
    const timer = setInterval(poll, COMMUNITY_EVENTS_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const events = data?.events.slice(0, COMMUNITY_EVENTS_DISPLAY) ?? [];
  const updated = data ? formatTimePM(data.fetchedAt) : null;

  return (
    <section
      className="glass-panel grid-card flex flex-col"
      style={{ gridColumn: "8 / span 5", gridRow: 4 }}
      aria-label="Community events in Calgary"
    >
      <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--grid-ink-muted)]">
        Community · Calgary Events
      </div>
      {data === undefined ? (
        <div className="min-h-0 flex-1">
          <UnconfiguredState
            title="Events feed"
            line="Loading the Calgary events feed…"
          />
        </div>
      ) : data === null ? (
        <div className="min-h-0 flex-1">
          <UnconfiguredState
            title="Events feed paused"
            line="The Calgary events feed did not answer — nothing is shown rather than invented."
          />
        </div>
      ) : events.length === 0 ? (
        <div className="min-h-0 flex-1">
          <UnconfiguredState
            title="No upcoming events"
            line="The Calgary feed lists nothing upcoming right now."
          />
        </div>
      ) : (
        <>
          <ul className="flex min-h-0 flex-1 flex-col justify-between gap-2">
            {events.map((event) => (
              <li
                key={`${event.title}|${event.startsAt}|${event.location ?? ""}`}
                className="rounded-[var(--inner-radius)] bg-white/10 px-3 py-2"
              >
                <div className="line-clamp-2 text-[15px] font-medium leading-snug">
                  {event.title}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="grid-pill grid-pill--sky tabular-nums">
                    {formatEventWhen(event.startsAt) ?? "Time to be confirmed"}
                  </span>
                  {event.location && (
                    <span className="grid-pill grid-pill--muted">
                      {event.location}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {updated && (
            <div className="pt-2 text-[11px] tabular-nums text-[var(--grid-ink-muted)]">
              Calgary feed · updated {updated}
              {data.stale ? " · showing the last good read" : ""}
            </div>
          )}
        </>
      )}
    </section>
  );
};
