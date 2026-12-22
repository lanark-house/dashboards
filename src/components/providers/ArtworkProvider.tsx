"use client";

import React, { createContext, useContext, useMemo } from "react";

import {
  assignArtwork,
  type ArtSlot,
  type SlotAssignment,
} from "../../lib/artwork/assign";
import { heroArtworkIdFor } from "../../lib/widgets/froggy-hero";
import { useTheme } from "./ThemeProvider";

const ArtworkContext = createContext<Map<string, SlotAssignment> | null>(
  null,
);

interface ArtworkProviderProps {
  /** The render's art-bearing slots, in priority order. */
  slots: readonly ArtSlot[];
  /** Whether the hero art plate is placed in this render; while it
   * is, its theme artwork is reserved and no other slot may take it. */
  heroPlaced: boolean;
  children: React.ReactNode;
}

/**
 * The render-cycle artwork assignment: one place decides which
 * artwork every art-bearing slot shows, guaranteeing no artwork
 * appears twice on screen at once. Slots the pools cannot cover
 * receive their placard instead.
 */
export const ArtworkProvider: React.FC<ArtworkProviderProps> = ({
  slots,
  heroPlaced,
  children,
}) => {
  const theme = useTheme();
  const assignments = useMemo(
    () =>
      assignArtwork(
        slots,
        heroPlaced ? [heroArtworkIdFor(theme.weatherTheme)] : [],
      ),
    [slots, heroPlaced, theme.weatherTheme],
  );
  return (
    <ArtworkContext.Provider value={assignments}>
      {children}
    </ArtworkContext.Provider>
  );
};

/** The assignment for one slot, or undefined outside a provider
 * (widgets rendered standalone fall back to their placard). */
export function useArtworkAssignment(
  slotId: string,
): SlotAssignment | undefined {
  return useContext(ArtworkContext)?.get(slotId);
}
