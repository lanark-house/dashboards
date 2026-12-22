import React from "react";
import type { UrgentAlert } from "../../lib/alerts/store";

interface UrgentAlertBannerProps {
  alert: UrgentAlert;
  /** How many further active alerts sit behind this one. */
  additionalCount?: number;
}

const SEVERITY_STYLES: Record<
  UrgentAlert["severity"],
  { background: string; border: string; badge: string; label: string }
> = {
  critical: {
    background: "var(--alert-critical-surface)",
    border: "var(--pastel-terracotta)",
    badge: "var(--pastel-terracotta)",
    label: "Critical",
  },
  warning: {
    background: "var(--alert-warning-surface)",
    border: "var(--pastel-sun-deep)",
    badge: "var(--pastel-sun-deep)",
    label: "Warning",
  },
  info: {
    background: "var(--alert-info-surface)",
    border: "var(--pastel-frog-deep)",
    badge: "var(--pastel-frog-deep)",
    label: "Notice",
  },
};

const AlertIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg
    width="44"
    height="40"
    viewBox="0 0 44 40"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M22 3 L42 37 L2 37 Z"
      fill="none"
      stroke={color}
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <line x1="22" y1="16" x2="22" y2="27" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="22" cy="32" r="2.2" fill={color} />
  </svg>
);

/**
 * The 6x2 urgent alert slot. Severity is carried by the badge text and
 * icon as well as colour, and the source and time stay visible so the
 * alert can be acted on at a glance.
 */
export const UrgentAlertBanner: React.FC<UrgentAlertBannerProps> = ({
  alert,
  additionalCount = 0,
}) => {
  const styles = SEVERITY_STYLES[alert.severity];
  const created = new Date(alert.createdAt);
  const timeLabel = created.toLocaleTimeString("en-CA", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div
      role="alert"
      className="box-border flex h-full w-full items-center gap-4 overflow-hidden rounded-card border-2 px-5 py-4"
      style={{ backgroundColor: styles.background, borderColor: styles.border }}
    >
      <AlertIcon color={styles.badge} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-pill px-2.5 py-[0.15rem] text-[0.72rem] font-bold uppercase tracking-[0.08em]"
            style={{ backgroundColor: styles.badge, color: "var(--ink-on-accent)" }}
          >
            {styles.label}
          </span>
          {alert.source && (
            <span
              className="rounded-pill border px-2.5 py-[0.15rem] text-[0.72rem] font-semibold tracking-[0.05em] text-ink-primary"
              style={{ borderColor: styles.border }}
            >
              {alert.source}
            </span>
          )}
          <span className="text-[0.8rem] text-ink-primary/75">
            {timeLabel}
          </span>
          {additionalCount > 0 && (
            <span className="text-[0.8rem] font-semibold text-ink-primary">
              +{additionalCount} more
            </span>
          )}
        </div>
        <div className="font-serif-display mt-[0.35rem] text-[1.6rem] font-semibold leading-[1.15] text-ink-primary">
          {alert.title}
        </div>
        {alert.detail && (
          <div className="mt-[0.2rem] line-clamp-2 overflow-hidden text-[0.95rem] text-ink-primary/85">
            {alert.detail}
          </div>
        )}
      </div>
    </div>
  );
};
