"use client";

import React from "react";

import { usePolledFeed } from "./usePolledFeed";

interface WorkPerformance {
  openPRs?: number;
  ciSuccessRate?: number;
  buildStatus?: string;
  commitsToday?: number;
  serverHealth?: { cpuUsage?: number; memoryUsage?: number };
}

/**
 * Row 6: DevOps & Server Vitals, a compact strip along the
 * bottom, out of the way. Its route has no source wired today —
 * the strip rests on the calm paused state rather than invented
 * vitals. When the route ever answers with real data, the strip
 * renders it as compact metrics, and holds the last good ones
 * through a failed refresh. It spans the full width: no
 * second utility card exists without a real source behind it.
 */
export const DevOpsStrip: React.FC = () => {
  const { data, stale } = usePolledFeed<WorkPerformance>(
    "/api/work-performance",
    60_000,
  );

  return (
    <footer
      className="glass-panel grid-card flex items-center gap-4"
      style={{ gridColumn: "1 / -1", gridRow: 6 }}
      aria-label="DevOps and server vitals"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/froggy/webp/icon-sleepy-frog.webp"
        alt=""
        width={34}
        height={34}
        className="h-[34px] w-[34px] rounded-[8px] object-cover"
      />
      <span className="text-[13px] font-bold uppercase tracking-[0.14em]">
        DevOps &amp; Server Vitals
      </span>
      {data ? (
        <div className="flex items-center gap-5 text-[15px] tabular-nums">
          {stale && (
            <span className="grid-pill grid-pill--lavender">Feed paused</span>
          )}
          {data.openPRs !== undefined && (
            <span>
              Open PRs{" "}
              <strong className="font-semibold">{data.openPRs} Active</strong>
            </span>
          )}
          {data.buildStatus && (
            <span className="grid-pill grid-pill--frog">{data.buildStatus}</span>
          )}
          {data.ciSuccessRate !== undefined && (
            <span>CI {data.ciSuccessRate}%</span>
          )}
          {data.commitsToday !== undefined && (
            <span>{data.commitsToday} commits pushed</span>
          )}
          {data.serverHealth?.cpuUsage !== undefined && (
            <span>CPU {data.serverHealth.cpuUsage}%</span>
          )}
          {data.serverHealth?.memoryUsage !== undefined && (
            <span>RAM {data.serverHealth.memoryUsage}%</span>
          )}
        </div>
      ) : (
        <>
          <span className="grid-pill grid-pill--lavender">Feed paused</span>
          <span className="text-[13px] text-[var(--grid-ink-muted)]">
            No source wired — awaiting a read-only GitLab token.
          </span>
        </>
      )}
    </footer>
  );
};
