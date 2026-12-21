import React from "react";
import { Spinner } from "../atoms/Spinner";
import { CloverIcon } from "../atoms/CloverIcon";

export type WidgetSize = "small" | "medium" | "large" | "xlarge";

interface StandardWidgetProps {
  title: string;
  /** Named footprint, kept for existing widgets. Explicit span props
   * below take precedence. Every named size is an allowed grid
   * footprint (see src/lib/grid/types.ts). */
  size?: WidgetSize;
  /** Grid footprint in grid units, from the allowed sizes. */
  colSpan?: number;
  rowSpan?: number;
  /** Explicit 1-based grid anchor; omit for auto-placement. */
  colStart?: number;
  rowStart?: number;
  loading?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const SIZE_SPANS: Record<WidgetSize, { colSpan: number; rowSpan: number }> = {
  small: { colSpan: 1, rowSpan: 1 },
  medium: { colSpan: 2, rowSpan: 1 },
  large: { colSpan: 2, rowSpan: 2 },
  xlarge: { colSpan: 3, rowSpan: 2 },
};

export const StandardWidget: React.FC<StandardWidgetProps> = ({
  title,
  size = "medium",
  colSpan,
  rowSpan,
  colStart,
  rowStart,
  loading = false,
  icon,
  children,
  className = "",
}) => {
  const cols = colSpan ?? SIZE_SPANS[size].colSpan;
  const rows = rowSpan ?? SIZE_SPANS[size].rowSpan;
  const placementStyle: React.CSSProperties = {
    gridColumn:
      colStart !== undefined
        ? `${colStart} / span ${cols}`
        : `span ${cols} / span ${cols}`,
    gridRow:
      rowStart !== undefined
        ? `${rowStart} / span ${rows}`
        : `span ${rows} / span ${rows}`,
  };

  return (
    <div
      style={{
        ...placementStyle,
        backgroundColor: "rgba(255, 255, 255, 0.65)",
        border: "1px solid rgba(122, 139, 123, 0.25)",
        borderRadius: "1rem",
        padding: "1rem",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxShadow: "0 4px 15px -2px rgba(44, 53, 49, 0.05)",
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
          borderBottom: "1px stroke rgba(122, 139, 123, 0.2)",
          marginBottom: "0.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {icon ? icon : <CloverIcon className="w-4 h-4 text-[#8EA483]" />}
          <h3
            className="font-serif-display text-sm tracking-widest text-[#2C3531] uppercase font-semibold"
          >
            {title}
          </h3>
        </div>
        {loading && <Spinner className="w-4 h-4 text-[#C86D51]" />}
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ height: "1rem", backgroundColor: "rgba(122, 139, 123, 0.15)", borderRadius: "0.25rem", width: "75%" }} />
            <div style={{ height: "1.75rem", backgroundColor: "rgba(122, 139, 123, 0.15)", borderRadius: "0.25rem", width: "50%" }} />
            <div style={{ height: "0.75rem", backgroundColor: "rgba(122, 139, 123, 0.15)", borderRadius: "0.25rem", width: "80%" }} />
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};
