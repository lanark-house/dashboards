import React from "react";

import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";
import {
  seasonForDate,
  weatherThemeForCondition,
  type Season,
  type WeatherTheme,
} from "../../lib/theme/resolver";
import {
  FROGGY_PROP_LABELS,
  captionFor,
  conciseCaption,
  heroImageFor,
  isDegradedWeather,
  postureLabel,
} from "../../lib/widgets/froggy-hero";

export interface HomeFroggyHeroProps {
  condition: string;
  temp: number | null;
  summary: string;
  season?: Season;
  weatherTheme?: WeatherTheme;
  isNight?: boolean;
  presence?: string | null;
  degraded?: boolean;
}

export const HomeFroggyHero: React.FC<HomeFroggyHeroProps> = ({
  condition,
  temp,
  summary,
  season,
  weatherTheme,
  isNight = false,
  presence,
  degraded,
}) => {
  if (isDegradedWeather(temp, condition, degraded)) {
    return (
      <section
        aria-label="Weather"
        data-testid="home-froggy-hero"
        data-degraded="true"
        className="flex h-full w-full min-h-0 overflow-hidden rounded-2xl border border-surface-border bg-surface-card p-3"
      >
        <DegradedPlaceholder label="Weather resting right now" className="flex-1" />
      </section>
    );
  }

  const resolvedSeason = season ?? seasonForDate(new Date());
  const resolvedTheme =
    weatherTheme ?? weatherThemeForCondition(condition, isNight);
  const caption = conciseCaption(
    summary,
    captionFor(resolvedTheme, resolvedSeason),
  );
  const posture = postureLabel(presence);

  return (
    <section
      aria-label="Weather"
      data-testid="home-froggy-hero"
      data-season={resolvedSeason}
      data-weather={resolvedTheme}
      className="flex h-full w-full min-h-0 overflow-hidden rounded-2xl border border-surface-border bg-surface-card"
    >
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-4">
        <div className="flex items-center gap-2">
          <span className="truncate font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted">
            Airdrie · {resolvedSeason}
          </span>
          <span
            data-testid="froggy-posture-pill"
            className="shrink-0 rounded-full bg-pastel-frog/25 px-2 py-0.5 font-sans text-[10px] font-semibold text-pastel-frog-deep"
          >
            {posture}
          </span>
        </div>
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="font-serif-display text-5xl font-semibold tabular-nums text-ink-primary">
            {temp === null ? "—" : `${Math.round(temp)}°C`}
          </span>
          <span className="truncate font-serif-display text-2xl text-pastel-terracotta">
            {condition}
          </span>
        </div>
        <p className="line-clamp-2 font-serif-body text-sm italic leading-snug text-ink-muted">
          {caption}
        </p>
        <span className="w-fit shrink-0 rounded-full bg-pastel-sky/25 px-2 py-0.5 font-sans text-[10px] font-medium text-ink-muted">
          {FROGGY_PROP_LABELS[resolvedTheme]}
        </span>
      </div>
      <div className="relative w-[42%] shrink-0 overflow-hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImageFor(resolvedTheme)}
          alt=""
          className="froggy-hero-bob absolute inset-0 h-full w-full object-cover"
        />
      </div>
    </section>
  );
};
