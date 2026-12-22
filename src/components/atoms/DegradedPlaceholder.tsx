import React from "react";

export type DegradedVariant = "standard" | "compact";

interface DegradedPlaceholderProps {
  /** What is resting, e.g. the widget's title. Shown in both
   * variants when provided. */
  title?: string;
  /** One-line muted status, e.g. "Feed paused". */
  status?: string;
  /** Legacy alias for `status`. */
  label?: string;
  /** A preformatted last-known line (e.g. "Last updated 14:32").
   * Rendered only when the caller actually holds one in state —
   * never invented. */
  lastKnown?: string;
  /** "standard" is the vertical placard; "compact" is the slim
   * horizontal form for compact footprints. */
  variant?: DegradedVariant;
  /** Legacy alias for variant="compact". */
  compact?: boolean;
  className?: string;
}

const SLEEPY_FROG_SRC = "/froggy/webp/icon-sleepy-frog.webp";

/**
 * The single rendering for missing or offline data: a calm placard
 * on the degraded surface with the resting frog. Two forms — the
 * standard vertical placard (capped medallion, title, one-line
 * status) and the compact horizontal placard (a small framed
 * thumbnail beside the title and status) for slim slots. Values are
 * never rendered as NaN, undefined, or an error colour.
 */
export const DegradedPlaceholder: React.FC<DegradedPlaceholderProps> = ({
  title,
  status,
  label,
  lastKnown,
  variant,
  compact = false,
  className = "",
}) => {
  const resolvedVariant: DegradedVariant =
    variant ?? (compact ? "compact" : "standard");
  const statusText =
    status ?? label ?? (resolvedVariant === "compact" ? "Feed paused" : "No data right now");

  if (resolvedVariant === "compact") {
    return (
      <div
        role="status"
        data-testid="degraded-placeholder"
        data-variant="compact"
        className={`flex items-center gap-2.5 rounded-plate border border-border-hairline bg-surface-degraded px-3 py-2 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SLEEPY_FROG_SRC}
          alt=""
          className="h-8 w-8 shrink-0 rounded-plate border border-border-hairline object-cover"
        />
        <div className="flex min-w-0 flex-col">
          {title && (
            <span className="truncate font-sans text-xs font-semibold text-ink-primary">
              {title}
            </span>
          )}
          <span className="truncate font-sans text-[11px] text-ink-muted">
            {statusText}
          </span>
          {lastKnown && (
            <span className="truncate font-sans text-[11px] tabular-nums text-ink-muted">
              {lastKnown}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      data-testid="degraded-placeholder"
      data-variant="standard"
      className={`flex flex-col items-center justify-center gap-2 rounded-card border border-border-hairline bg-surface-degraded p-4 text-center ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SLEEPY_FROG_SRC}
        alt=""
        className="h-16 w-16 rounded-plate object-cover"
      />
      {title && (
        <span className="font-serif-display text-sm font-semibold text-ink-primary">
          {title}
        </span>
      )}
      <span className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted">
        {statusText}
      </span>
      {lastKnown && (
        <span className="font-sans text-[11px] tabular-nums text-ink-muted">
          {lastKnown}
        </span>
      )}
    </div>
  );
};
