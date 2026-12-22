import React from "react";
import { Spinner } from "../atoms/Spinner";
import { CloverIcon } from "../atoms/CloverIcon";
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
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const StandardWidget: React.FC<StandardWidgetProps> = ({
  title,
  loading = false,
  degraded = false,
  icon,
  children,
  className = "",
}) => {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        backgroundColor: "color-mix(in srgb, var(--surface-card) 65%, transparent)",
        border: "1px solid var(--surface-border)",
        borderRadius: "1rem",
        padding: "1rem",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxShadow: "0 4px 15px -2px rgb(0 0 0 / 0.06)",
        backdropFilter: "blur(6px)",
        overflow: "hidden",
        position: "relative",
      }}
      className={className}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "0.5rem",
          borderBottom: "1px solid var(--surface-border)",
          marginBottom: "0.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {icon ? icon : <CloverIcon className="w-4 h-4 text-pastel-frog" />}
          <h3
            className="font-serif-display text-sm tracking-widest text-ink-primary uppercase font-semibold"
          >
            {title}
          </h3>
        </div>
        {loading && <Spinner className="w-4 h-4 text-pastel-terracotta" />}
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ height: "1rem", backgroundColor: "color-mix(in srgb, var(--ink-muted) 15%, transparent)", borderRadius: "0.25rem", width: "75%" }} />
            <div style={{ height: "1.75rem", backgroundColor: "color-mix(in srgb, var(--ink-muted) 15%, transparent)", borderRadius: "0.25rem", width: "50%" }} />
            <div style={{ height: "0.75rem", backgroundColor: "color-mix(in srgb, var(--ink-muted) 15%, transparent)", borderRadius: "0.25rem", width: "80%" }} />
          </div>
        ) : degraded ? (
          <DegradedPlaceholder className="flex-1" />
        ) : (
          children
        )}
      </div>
    </div>
  );
};
