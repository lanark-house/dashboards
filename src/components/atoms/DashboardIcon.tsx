import React from "react";

/** The icon size scale: xs 12px, sm 14px, md 16px. No icon renders
 * larger than 20px anywhere on the dashboard. */
export type DashboardIconSize = "xs" | "sm" | "md";

const SIZE_CLASS: Record<DashboardIconSize, string> = {
  xs: "w-3 h-3",
  sm: "w-3.5 h-3.5",
  md: "w-4 h-4",
};

/** The clover brand mark, drawn once. Every header glyph on the
 * dashboard renders these paths through DashboardIcon (or the
 * CloverIcon compatibility wrapper). */
export const CLOVER_PATHS = (
  <>
    <path d="M12 10.5C10.8 7.8 7.5 7.2 6.2 8.6C4.8 10 5.2 13 7.8 14.2C9.2 13 11.2 11.8 12 10.5Z" />
    <path d="M13.5 12C16.2 10.8 16.8 7.5 15.4 6.2C14 4.8 11 5.2 9.8 7.8C11 9.2 12.2 11.2 13.5 12Z" />
    <path d="M12 13.5C10.8 16.2 7.5 16.8 6.2 15.4C4.8 14 5.2 11 7.8 9.8C9.2 11 11.2 12.2 12 13.5Z" />
    <path d="M10.5 12C7.8 13.2 7.2 16.5 8.6 17.8C10 19.2 13 18.8 14.2 16.2C13 14.8 11.8 12.8 10.5 12Z" />
    <path
      d="M12 13C11 16 9.5 19.5 7 21"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      fill="none"
    />
  </>
);

interface DashboardIconProps {
  /** Size from the icon scale. Ignored when className carries its
   * own size utilities (the legacy CloverIcon call pattern). */
  size?: DashboardIconSize;
  /** Colour and other utilities; the glyph paints in currentColor. */
  className?: string;
  /** Decorative icons are hidden from assistive technology. Pass
   * false with a label for a meaningful icon. */
  decorative?: boolean;
  label?: string;
}

/**
 * The one icon component: the clover brand mark at a scale size,
 * consistent stroke, currentColor. Widget headers render this
 * instead of inline SVG.
 */
export const DashboardIcon: React.FC<DashboardIconProps> = ({
  size = "md",
  className = "",
  decorative = true,
  label,
}) => {
  return (
    <svg
      className={`shrink-0 ${SIZE_CLASS[size]} ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
    >
      {CLOVER_PATHS}
    </svg>
  );
};
