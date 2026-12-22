import React from "react";

import { CLOVER_PATHS } from "./DashboardIcon";

/**
 * Compatibility wrapper for the className-sized call pattern (the
 * clock pill). New code renders DashboardIcon, which carries the
 * size scale; both draw the same CLOVER_PATHS glyph.
 */
export const CloverIcon: React.FC<{ className?: string }> = ({
  className = "w-5 h-5 text-pastel-frog",
}) => (
  <svg
    className={`shrink-0 ${className}`}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    {CLOVER_PATHS}
  </svg>
);
