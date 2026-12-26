"use client";

import React from "react";

import { GridCardBoundary } from "./GridCardBoundary";
import { UnconfiguredState } from "./UnconfiguredState";

interface ScheduleRowProps {
  calendarsConfigured: boolean;
  feedDown: boolean;
}

/**
 * Row 4: calendars and community events. Neither source exists
 * today — Home Assistant reports no calendar.* entities and no
 * community event feed is configured — so both cards rest in
 * their unconfigured state until a real source is wired. No event
 * is ever invented to fill the space.
 */
export const ScheduleRow: React.FC<ScheduleRowProps> = ({
  calendarsConfigured,
  feedDown,
}) => (
  <>
    <GridCardBoundary name="Calendars" style={{ gridColumn: "1 / span 7", gridRow: 4 }}>
      <section
        className="glass-panel grid-card flex flex-col"
        style={{ gridColumn: "1 / span 7", gridRow: 4 }}
        aria-label="Calendars and meetings"
      >
        <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--grid-ink-muted)]">
          Calendars · Upcoming
        </div>
        <div className="min-h-0 flex-1">
          <UnconfiguredState
            title="No calendar wired"
            line={
              feedDown
                ? "Home Assistant did not answer — calendar state is unknown."
                : calendarsConfigured
                  ? "A calendar entity exists, but the grid does not read its events yet."
                  : "Home Assistant has no calendar entities — add one to fill this card."
            }
          />
        </div>
      </section>
    </GridCardBoundary>
    <GridCardBoundary name="Community events" style={{ gridColumn: "8 / span 5", gridRow: 4 }}>
      <section
        className="glass-panel grid-card flex flex-col"
        style={{ gridColumn: "8 / span 5", gridRow: 4 }}
        aria-label="Community events"
      >
        <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--grid-ink-muted)]">
          Community · Local Events
        </div>
        <div className="min-h-0 flex-1">
          <UnconfiguredState
            title="No event feed"
            line="No community event feed is configured for the dashboard."
          />
        </div>
      </section>
    </GridCardBoundary>
  </>
);
