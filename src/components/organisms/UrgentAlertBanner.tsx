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
    background: "color-mix(in srgb, var(--pastel-terracotta) 22%, transparent)",
    border: "var(--pastel-terracotta)",
    badge: "var(--pastel-terracotta)",
    label: "Critical",
  },
  warning: {
    background: "color-mix(in srgb, var(--pastel-sun) 28%, transparent)",
    border: "var(--pastel-sun-deep)",
    badge: "var(--pastel-sun-deep)",
    label: "Warning",
  },
  info: {
    background: "color-mix(in srgb, var(--pastel-frog) 22%, transparent)",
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
    style={{ flexShrink: 0 }}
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
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        backgroundColor: styles.background,
        border: `2px solid ${styles.border}`,
        borderRadius: "1rem",
        padding: "1rem 1.25rem",
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        overflow: "hidden",
      }}
    >
      <AlertIcon color={styles.badge} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              backgroundColor: styles.badge,
              color: "var(--ink-on-accent)",
              borderRadius: "999px",
              padding: "0.15rem 0.6rem",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {styles.label}
          </span>
          {alert.source && (
            <span
              style={{
                border: `1px solid ${styles.border}`,
                borderRadius: "999px",
                padding: "0.15rem 0.6rem",
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.05em",
                color: "var(--ink-primary)",
              }}
            >
              {alert.source}
            </span>
          )}
          <span style={{ fontSize: "0.8rem", color: "var(--ink-primary)", opacity: 0.75 }}>
            {timeLabel}
          </span>
          {additionalCount > 0 && (
            <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--ink-primary)" }}>
              +{additionalCount} more
            </span>
          )}
        </div>
        <div
          className="font-serif-display"
          style={{
            fontSize: "1.6rem",
            fontWeight: 600,
            color: "var(--ink-primary)",
            lineHeight: 1.15,
            marginTop: "0.35rem",
          }}
        >
          {alert.title}
        </div>
        {alert.detail && (
          <div
            style={{
              fontSize: "0.95rem",
              color: "var(--ink-primary)",
              opacity: 0.85,
              marginTop: "0.2rem",
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
            }}
          >
            {alert.detail}
          </div>
        )}
      </div>
    </div>
  );
};
