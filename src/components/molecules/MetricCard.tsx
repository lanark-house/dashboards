import React from "react";
import { Typography } from "../atoms/Typography";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";

interface MetricCardProps {
  title: string;
  value: string | number | null | undefined;
  subtext?: string;
  trend?: "up" | "down" | "neutral";
  className?: string;
}

const isMissing = (value: string | number | null | undefined): boolean =>
  value === null ||
  value === undefined ||
  value === "" ||
  (typeof value === "number" && !Number.isFinite(value)) ||
  (typeof value === "string" && value.trim().toLowerCase() === "nan");

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtext,
  trend,
  className = "",
}) => {
  const trendColor =
    trend === "up"
      ? "text-accent-status-ok"
      : trend === "down"
      ? "text-pastel-rose-deep"
      : "text-ink-muted";

  if (isMissing(value)) {
    return (
      <div
        className={`surface-card flex h-full flex-col justify-between overflow-hidden p-5 ${className}`}
      >
        <Typography variant="caption">{title}</Typography>
        <DegradedPlaceholder compact className="mt-1 flex-1" />
      </div>
    );
  }

  return (
    <div
      className={`surface-card flex h-full flex-col justify-between overflow-hidden p-5 ${className}`}
    >
      <Typography variant="caption">{title}</Typography>
      <div className="mt-1 flex items-baseline justify-between">
        <Typography variant="metric">{value}</Typography>
        {subtext && (
          <span className={`text-xs font-semibold tabular-nums ${trendColor}`}>
            {trend === "up" ? "▲ " : trend === "down" ? "▼ " : ""}
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
};
