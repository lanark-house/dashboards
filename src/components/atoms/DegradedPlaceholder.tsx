import React from "react";

interface DegradedPlaceholderProps {
  /** Calm label shown in place of the missing value. */
  label?: string;
  /** Compact rendering for inline slots such as sparklines. */
  compact?: boolean;
  className?: string;
}

/**
 * The single rendering for missing or offline telemetry: a dashed
 * pastel-lavender frame with the resting frog. Values are never
 * rendered as NaN, undefined, or an error colour.
 */
export const DegradedPlaceholder: React.FC<DegradedPlaceholderProps> = ({
  label = "No data right now",
  compact = false,
  className = "",
}) => {
  return (
    <div
      role="status"
      data-testid="degraded-placeholder"
      className={`flex flex-col items-center justify-center text-center rounded-card border-2 border-dashed border-pastel-lavender bg-surface-degraded ${
        compact ? "gap-1 p-2" : "gap-2 p-4"
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/froggy/icon-sleepy-frog.jpg"
        alt=""
        className={`rounded-plate object-cover ${compact ? "w-10 h-10" : "w-16 h-16"}`}
      />
      <span className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
    </div>
  );
};
