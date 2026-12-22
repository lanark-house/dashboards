"use client";

import React from "react";

import { useTheme } from "../providers/ThemeProvider";
import { artworkById } from "../../lib/artwork/catalog";
import {
  captionFor,
  heroArtworkIdFor,
  heroImageFor,
} from "../../lib/widgets/froggy-hero";

/**
 * The hero art plate: the seasonal Froggy artwork as a full-bleed
 * gallery plate — artwork only, with no caption bar or text block
 * over or under the image. It carries no weather data — the Weather
 * widget is the dashboard's single weather display. The artwork
 * follows the resolved theme, which the page-level ThemeProvider
 * derives from the live weather condition and the clock.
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
    </section>
  );
};
