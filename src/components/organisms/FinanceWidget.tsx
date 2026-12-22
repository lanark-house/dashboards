"use client";

import React, { useEffect, useState } from "react";
import { StandardWidget, WidgetSize } from "../templates/StandardWidget";
import { MetricCard } from "../molecules/MetricCard";
import { Sparkline } from "../molecules/Sparkline";
import { StatusIndicator } from "../molecules/StatusIndicator";
import { DashboardIcon } from "../atoms/DashboardIcon";
import type { FinancePayload } from "@/lib/finance/store";

const POLL_MS = 300_000;

const formatSigned = (value: number): string =>
  `${value < 0 ? "-" : "+"}$${Math.abs(value).toLocaleString()}`;

const formatSignedPercent = (value: number): string =>
  `${value < 0 ? "-" : "+"}${Math.abs(value)}%`;

export const FinanceWidget: React.FC<{ size?: WidgetSize }> = ({ size = "medium" }) => {
  const [data, setData] = useState<FinancePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/finance");
        const json = await res.json();
        if (!cancelled) setData(json.data ?? null);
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

  const compact = size === "small" || size === "medium";

  return (
    <StandardWidget
      title="Finance & Assets"
      size={size}
      loading={loading}
      degraded={!loading && data === null}
      degradedStatus="Finance feed paused"
      icon={<DashboardIcon name="finance" size="md" className="text-pastel-frog" />}
    >
      {data && (
        compact ? (
          <div className="flex items-center justify-between gap-2 p-1 overflow-hidden">
            <span className="font-serif-display text-3xl font-semibold tabular-nums text-ink-primary">
              ${data.portfolioValue.toLocaleString()}
            </span>
            <span
              className={`shrink-0 font-sans text-sm font-medium tabular-nums ${
                data.dayChange < 0 ? "text-pastel-rose-deep" : "text-pastel-frog-deep"
              }`}
            >
              {formatSigned(data.dayChange)} ({formatSignedPercent(data.dayChangePercent)})
            </span>
          </div>
        ) : (
        <div className="flex flex-col justify-between h-full gap-2 p-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-sans text-xs uppercase text-ink-muted font-semibold tracking-wider">
                Portfolio Net
              </span>
              <div className="font-serif-display text-3xl font-semibold tabular-nums text-ink-primary">
                ${data.portfolioValue.toLocaleString()}
              </div>
            </div>
            <StatusIndicator status={data.marketStatus} label={data.marketStatus} />
          </div>

          <div className="flex items-center justify-between gap-2">
            <MetricCard
              title="24h Performance"
              value={formatSigned(data.dayChange)}
              subtext={formatSignedPercent(data.dayChangePercent)}
              trend={data.dayChange < 0 ? "down" : data.dayChange > 0 ? "up" : "neutral"}
              className="flex-1 px-2.5 py-1.5 rounded-plate border border-border-hairline bg-surface-card-muted"
            />
            {data.sparkline && (
              <div className="w-1/2">
                <Sparkline data={data.sparkline} color="var(--pastel-frog)" height={32} />
              </div>
            )}
          </div>
        </div>
        )
      )}
    </StandardWidget>
  );
};
