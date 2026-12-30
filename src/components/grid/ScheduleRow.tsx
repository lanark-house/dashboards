"use client";

import React from "react";

import { arrivalAge } from "../../lib/grid/format";
import type { NotificationReading } from "../../lib/grid/notifications";
import { CommunityEventsCard } from "./CommunityEventsCard";
import { GridCardBoundary } from "./GridCardBoundary";
import { UnconfiguredState } from "./UnconfiguredState";

/** One notification: its title (or app) and age, then its text. */
const NotificationItem: React.FC<{
  notification: NotificationReading;
  now: Date;
}> = ({ notification: { title, text, app, receivedAt }, now }) => {
  const heading = title ?? app;
  return (
    <li className="w-full">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-[14px] font-semibold">
          {heading ?? text}
        </span>
        <time
          dateTime={receivedAt}
          className="shrink-0 text-[12px] tabular-nums text-[var(--grid-ink-muted)]"
        >
          {arrivalAge(receivedAt, now)}
        </time>
      </div>
      {heading && text && text !== heading && (
        <div className="line-clamp-2 break-words text-[12px] leading-snug text-[var(--grid-ink-muted)]">
          {text}
        </div>
      )}
    </li>
  );
};

/** The muse.ai channel's message, badged apart from the phone's own. */
const MuseMessageItem: React.FC<{ message: string }> = ({ message }) => (
  <li className="flex w-full items-start gap-2.5">
    <span className="grid-pill grid-pill--lavender shrink-0">MUSE</span>
    <span className="min-w-0 break-words text-[14px] font-semibold leading-snug">
      {message}
    </span>
  </li>
);

interface ScheduleRowProps {
  notifications: NotificationReading[];
  /** Pinned above the notifications; null when the slot is empty. */
  museMessage: string | null;
  now: Date;
  feedDown: boolean;
}

/**
 * Row 4: recent phone notifications and community events. The
 * notifications are those the server has captured since it started;
 * a muse.ai channel message is pinned above them while there is one;
 * the events card reads its own aggregated feed. Nothing is ever
 * invented to fill the space.
 */
export const ScheduleRow: React.FC<ScheduleRowProps> = ({
  notifications,
  museMessage,
  now,
  feedDown,
}) => (
  <>
    <GridCardBoundary name="Notifications" style={{ gridColumn: "1 / span 7", gridRow: 4 }}>
      <section
        className="glass-panel grid-card flex flex-col"
        style={{ gridColumn: "1 / span 7", gridRow: 4 }}
        aria-label="Phone notifications"
      >
        <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--grid-ink-muted)]">
          Phone · Notifications
        </div>
        {museMessage !== null || notifications.length > 0 ? (
          // Items that do not fit wrap into a second column outside the
          // card, so the clipped edge never cuts through one.
          <ul className="flex min-h-0 flex-1 flex-col flex-wrap content-start gap-y-2.5 overflow-hidden">
            {museMessage !== null && <MuseMessageItem message={museMessage} />}
            {notifications.map((notification, index) => (
              <NotificationItem
                key={`${notification.receivedAt}-${index}`}
                notification={notification}
                now={now}
              />
            ))}
          </ul>
        ) : (
          <div className="min-h-0 flex-1">
            <UnconfiguredState
              title="No notifications yet"
              line={
                feedDown
                  ? "Home Assistant did not answer — the feed resumes when it does."
                  : "New phone notifications appear here as they arrive."
              }
            />
          </div>
        )}
      </section>
    </GridCardBoundary>
    <GridCardBoundary name="Community events" style={{ gridColumn: "8 / span 5", gridRow: 4 }}>
      <CommunityEventsCard />
    </GridCardBoundary>
  </>
);
