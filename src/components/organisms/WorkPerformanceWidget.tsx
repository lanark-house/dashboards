"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, WidgetSize } from "../templates/StandardWidget";
import { Badge } from "../atoms/Badge";
import { DashboardIcon } from "../atoms/DashboardIcon";

const POLL_MS = 300_000;

interface WorkPerformanceData {
  openPRs: number;
  ciSuccessRate: number;
  buildStatus: "PASSING" | "FAILING";
  commitsToday: number;
  serverHealth: {
    cpuUsage: number;
    memoryUsage: number;
  };
}

export const WorkPerformanceWidget: React.FC<{ size?: WidgetSize }> = ({
  size = "medium",
}) => {
  const [data, setData] = useState<WorkPerformanceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/work-performance");
        const json = await res.json();
        if (!cancelled && json.data) setData(json.data);
      } catch {
        // Keep the last known data; the next poll retries.
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <StandardWidget
      title="DevOps & Server Vitals"
      size={size}
      loading={loading}
      degraded={!loading && data === null}
      degradedStatus="DevOps feed paused"
      icon={<DashboardIcon name="server" size="md" className="text-pastel-frog" />}
    >
      {data &&
        (size === "large" ? (
          <div className="flex h-full min-h-0 flex-col justify-center gap-2 px-1">
            <div>
              <span className="block truncate font-sans text-xs uppercase text-ink-muted font-semibold">Open Pull Requests</span>
              <div className="truncate font-serif-display text-2xl font-semibold tabular-nums text-ink-primary">{data.openPRs} Active</div>
              <span className="block truncate font-sans text-xs tabular-nums text-pastel-frog-deep font-medium">CI Build {data.ciSuccessRate}%</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge label="CI PASSING" variant="success" />
              <span className="font-sans text-xs text-ink-muted">{data.commitsToday} commits pushed</span>
            </div>
            <div className="flex items-center gap-3 self-start text-xs tabular-nums text-ink-primary bg-surface-canvas/90 px-3 py-1.5 rounded-plate border border-border-hairline">
              <span>CPU: <strong className="text-pastel-frog-deep">{data.serverHealth.cpuUsage}%</strong></span>
              <span>RAM: <strong className="text-pastel-terracotta">{data.serverHealth.memoryUsage}%</strong></span>
            </div>
          </div>
        ) : (
        <div className="flex items-center justify-between h-full min-h-0 px-2 gap-4">
          <div className="min-w-0">
            <span className="block truncate font-sans text-xs uppercase text-ink-muted font-semibold">Open Pull Requests</span>
            <div className="truncate font-serif-display text-2xl font-semibold leading-tight tabular-nums text-ink-primary">{data.openPRs} Active</div>
            <span className="block truncate font-sans text-xs tabular-nums text-pastel-frog-deep font-medium">CI Build {data.ciSuccessRate}%</span>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="text-right">
              <Badge label="CI PASSING" variant="success" />
              <div className="font-sans text-xs text-ink-muted mt-1">{data.commitsToday} commits pushed</div>
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums text-ink-primary bg-surface-canvas/90 px-3 py-1.5 rounded-plate border border-border-hairline">
              <span>CPU: <strong className="text-pastel-frog-deep">{data.serverHealth.cpuUsage}%</strong></span>
              <span>RAM: <strong className="text-pastel-terracotta">{data.serverHealth.memoryUsage}%</strong></span>
            </div>
          </div>
        </div>
        ))}
    </StandardWidget>
  );
};
