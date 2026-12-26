import React from "react";

import { GRID_POLL_MS } from "../../lib/grid/config";
import { WidgetErrorBoundary } from "../templates/WidgetErrorBoundary";
import { UnconfiguredState } from "./UnconfiguredState";

interface GridCardBoundaryProps {
  name: string;
  /** The card's grid placement, so the resting card holds its slot. */
  style: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Isolates one grid card. A card that throws rests in its own slot
 * while the others carry on, and is mounted afresh on the poll
 * cadence until it renders again.
 */
export const GridCardBoundary: React.FC<GridCardBoundaryProps> = ({
  name,
  style,
  children,
}) => (
  <WidgetErrorBoundary
    name={name}
    retryMs={GRID_POLL_MS}
    fallback={
      <section className="glass-panel grid-card" style={style} aria-label={name}>
        <UnconfiguredState
          title={`${name} resting`}
          line="This card could not be drawn — it will try again shortly."
        />
      </section>
    }
  >
    {children}
  </WidgetErrorBoundary>
);
