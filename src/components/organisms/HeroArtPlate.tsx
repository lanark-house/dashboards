"use client";

import React from "react";

import { useTheme } from "../providers/ThemeProvider";
import { artworkById } from "../../lib/artwork/catalog";
import {
  FROGGY_PROP_LABELS,
  captionFor,
  heroArtworkIdFor,
  heroImageFor,
} from "../../lib/widgets/froggy-hero";

/**
 * The hero art plate: the seasonal Froggy artwork as a full-bleed
 * gallery plate with a quiet caption bar (artwork title, caption,
 * series metadata). It carries no weather data — the Weather widget
 * is the dashboard's single weather display. The artwork follows the
 * resolved theme, which the page-level ThemeProvider derives from
 * the live weather condition and the clock.
 */
export const HeroArtPlate: React.FC = () => {
  const theme = useTheme();
  const caption = captionFor(theme.weatherTheme, theme.season);
  const artworkTitle =
    artworkById(heroArtworkIdFor(theme.weatherTheme))?.title ??
    "Seasonal Froggy artwork";
  const heroAlt = `${artworkTitle} — ${caption.charAt(0).toLowerCase()}${caption.slice(1)}`;

  return (
    <section
      data-testid="hero-art-plate"
      data-season={theme.season}
      data-weather={theme.weatherTheme}
      className="froggy-glass-card relative h-full w-full min-h-0 overflow-hidden rounded-plate"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={heroImageFor(theme.weatherTheme)}
        alt={heroAlt}
        fetchPriority="high"
        className="froggy-hero-bob absolute inset-0 h-full w-full object-cover"
      />
      <div className="caption-bar absolute inset-x-0 bottom-0 z-10">
        <div className="flex items-end justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <div className="truncate font-serif-display text-xl font-semibold leading-tight text-ink-primary">
              Weather Frog
            </div>
            <p className="truncate font-serif-body text-sm italic leading-snug text-ink-muted">
              {caption}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-sans text-[10px] font-medium uppercase tracking-widest text-ink-muted">
              {FROGGY_PROP_LABELS[theme.weatherTheme]}
            </div>
            <div className="font-sans text-[10px] uppercase tracking-widest text-ink-muted">
              Froggy Series · {theme.season}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
