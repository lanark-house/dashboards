"use client";

import React, { useEffect, useState } from "react";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";

const POLL_MS = 60_000;

interface PersonalData {
  nowPlaying: {
    title: string;
    artist: string;
    album: string;
    isPlaying: boolean;
  } | null;
  reminders: Array<{
    id: string;
    text: string;
    time: string;
    completed: boolean;
  }> | null;
  anniversary: {
    title: string;
    daysLeft: number;
    targetDate: string;
    subtitle: string;
  } | null;
}

const NOTES_CARD_CLASS =
  "surface-card p-4 flex flex-col justify-between overflow-hidden min-h-0 min-w-0";
const MEDIA_CARD_CLASS =
  "froggy-glass-card p-4 flex flex-col justify-between overflow-hidden min-h-0 min-w-0";
const LABEL_CLASS =
  "font-sans text-xs uppercase tracking-widest text-ink-muted font-semibold";
const MEDIA_LABEL_CLASS =
  "font-sans text-xs uppercase tracking-widest text-ink-glass-muted font-semibold";

export const SecondaryInfoWidget: React.FC = () => {
  const [data, setData] = useState<PersonalData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/personal");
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

  if (!data) {
    if (loading) {
      return (
        <div className="w-full h-full flex items-center justify-center p-4">
          <span className="font-serif-display text-sm text-ink-muted">Loading dashboard telemetry...</span>
        </div>
      );
    }
    return <DegradedPlaceholder label="Notes & music resting" className="w-full h-full" />;
  }

  const reminders = data.reminders;
  const nowPlaying = data.nowPlaying;

  return (
    <div className="w-full h-full grid grid-cols-2 gap-3">
      {/* Shared Notes */}
      {reminders ? (
        <div className={NOTES_CARD_CLASS}>
          <div className="flex items-center justify-between mb-1">
            <span className={LABEL_CLASS}>
              Shared Notes
            </span>
            <span className="text-[10px] bg-pastel-frog/20 text-pastel-frog-deep px-2 py-0.5 rounded-pill font-semibold">
              {reminders.length} Active
            </span>
          </div>
          <div className="space-y-1.5 overflow-hidden flex-1 min-h-0 justify-center flex flex-col">
            {reminders.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-xs">
                <div className={`w-2 h-2 rounded-full ${item.completed ? "bg-pastel-frog-deep" : "bg-pastel-terracotta"}`} />
                <span className={`truncate ${item.completed ? "line-through text-ink-muted" : "text-ink-primary font-medium"}`}>
                  {item.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <DegradedPlaceholder
          title="Shared Notes"
          status="Notes feed paused"
          className="h-full min-h-0 min-w-0"
        />
      )}

      {/* Now Playing */}
      {nowPlaying ? (
        <div className={MEDIA_CARD_CLASS}>
          <div className="flex items-center justify-between">
            <span className={MEDIA_LABEL_CLASS}>
              Now Playing
            </span>
            <div className="flex gap-1 items-end h-3">
              <div className="w-0.5 h-3 bg-pastel-terracotta animate-pulse" />
              <div className="w-0.5 h-2 bg-pastel-terracotta animate-bounce" />
              <div className="w-0.5 h-3.5 bg-pastel-terracotta animate-pulse" />
            </div>
          </div>
          <div>
            <div className="font-serif-display text-lg text-ink-glass font-semibold truncate">
              {nowPlaying.title}
            </div>
            <div className="font-sans text-xs text-ink-glass-muted truncate">
              {nowPlaying.artist}
            </div>
          </div>
          <div className="font-sans text-[11px] text-pastel-terracotta font-medium border-t border-border-hairline pt-1.5 truncate">
            {nowPlaying.album}
          </div>
        </div>
      ) : (
        <DegradedPlaceholder
          title="Now Playing"
          status="Music feed paused"
          className="h-full min-h-0 min-w-0"
        />
      )}
    </div>
  );
};
