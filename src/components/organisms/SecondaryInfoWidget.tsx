"use client";

import React from "react";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";

/**
 * Shared notes and now playing have no live source wired: there is
 * no notes store and no media-player feed behind this widget. It
 * rests on the degraded placeholder rather than presenting
 * invented notes or a track nothing is playing.
 */
export const SecondaryInfoWidget: React.FC = () => {
  return (
    <DegradedPlaceholder
      label="Notes & music resting"
      className="w-full h-full"
    />
  );
};
