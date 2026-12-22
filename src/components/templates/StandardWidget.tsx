import React from "react";
import { Spinner } from "../atoms/Spinner";
import { DashboardIcon } from "../atoms/DashboardIcon";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";

export type WidgetSize = "small" | "medium" | "large" | "xlarge";

interface StandardWidgetProps {
  title: string;
  /** The form factor the layout layer assigned this placement
   * (derived from its masonry footprint); widgets with compact
   * forms render them at "small"/"medium". The shell itself fills
   * whatever box the layout layer positions it in. */
  size?: WidgetSize;
  loading?: boolean;
  /** When true, the body renders the degraded placeholder instead of
   * children: the widget's data is missing or offline. */
  degraded?: boolean;
  /** One-line status for the degraded placeholder, e.g. "Weather
   * feed paused". Defaults to a generic resting line. */
  degradedStatus?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * The one card shell: a matte data placard on the surface-card
 * token recipe (solid fill, hairline border, card radius, card
 * shadow). Glass is reserved for hero and media surfaces; data
 * widgets render on this.
 */
export const StandardWidget: React.FC<StandardWidgetProps> = ({
  title,
  size = "medium",
  loading = false,
  degraded = false,
  degradedStatus,
  icon,
  children,
  className = "",
}) => {
  const compactForm = size === "small" || size === "medium";
  return (
    <div
      className={`surface-card relative flex h-full w-full flex-col justify-between overflow-hidden ${compactForm ? "p-3" : "p-4"} ${className}`}
    >
      <div
        className={`flex items-center justify-between border-b border-border-hairline ${compactForm ? "mb-1.5 pb-1.5" : "mb-2 pb-2"}`}
      >
        <div className="flex items-center gap-2">
          {icon ? icon : <DashboardIcon size="md" className="text-pastel-frog" />}
          <h3 className="font-serif-display text-sm font-semibold uppercase tracking-widest text-ink-primary">
            {title}
          </h3>
        </div>
        {loading && <Spinner className="w-4 h-4 text-pastel-terracotta" />}
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden">
        {loading ? (
          <div className="flex flex-col gap-2">
            <div className="h-4 w-3/4 rounded-sm bg-ink-muted/15" />
            <div className="h-7 w-1/2 rounded-sm bg-ink-muted/15" />
            <div className="h-3 w-4/5 rounded-sm bg-ink-muted/15" />
          </div>
        ) : degraded ? (
          <DegradedPlaceholder
            variant={compactForm ? "compact" : "standard"}
            status={degradedStatus}
            className={compactForm ? "" : "flex-1"}
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
};
