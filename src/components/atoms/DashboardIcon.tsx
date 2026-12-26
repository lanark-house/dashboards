import React from "react";

/** The icon size scale: xs 12px, sm 14px, md 16px. No icon renders
 * larger than 20px anywhere on the dashboard. */
export type DashboardIconSize = "xs" | "sm" | "md";

const SIZE_CLASS: Record<DashboardIconSize, string> = {
  xs: "w-3 h-3",
  sm: "w-3.5 h-3.5",
  md: "w-4 h-4",
};

/** The clover brand mark, drawn once. It is the dashboard's default
 * glyph (the StandardWidget fallback) and the clock pill's mark,
 * rendered through DashboardIcon or the CloverIcon wrapper. */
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

/** The per-module glyphs: each widget family carries its own mark,
 * drawn in one stroke style (1.7 weight, round caps and joins,
 * currentColor) so the set reads as a family without repeating a
 * single glyph on every header. */
export type DashboardIconName =
  | "clover"
  | "weather"
  | "home"
  | "finance"
  | "server"
  | "sparkle"
  | "comic"
  | "air"
  | "hacker-news"
  | "sun"
  | "aurora"
  | "art"
  | "phone"
  | "bolt";

const STROKE_GLYPHS: Record<
  Exclude<DashboardIconName, "clover">,
  React.ReactNode
> = {
  weather: (
    <>
      <circle cx="8" cy="7.5" r="2.8" />
      <path d="M8 2.5v1.6M3 7.5h1.6M4.5 4l1.1 1.1M11.5 4l-1.1 1.1" />
      <path d="M10.5 20h7.3a3.4 3.4 0 0 0 .7-6.7 5.4 5.4 0 0 0-10.4-1.2A3.8 3.8 0 0 0 10.5 20Z" />
    </>
  ),
  home: (
    <>
      <path d="M4 11.2 12 4l8 7.2" />
      <path d="M6.2 9.4V20h11.6V9.4" />
      <path d="M10.3 20v-4.8h3.4V20" />
    </>
  ),
  finance: (
    <>
      <path d="M4 4v15.5h16" />
      <path d="M8.5 19.5v-4M12.8 19.5v-7M17.1 19.5V9" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="4" width="16" height="7" rx="2" />
      <rect x="4" y="13" width="16" height="7" rx="2" />
      <circle cx="8" cy="7.5" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="8" cy="16.5" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  sparkle: (
    <>
      <path d="M11 4c.5 3.9 1.8 5.7 5.5 6.6-3.7.9-5 2.7-5.5 6.6C10.5 13.7 9.2 11.9 5.5 11 9.2 10.1 10.5 7.9 11 4Z" />
      <path d="M18.6 14.6c.25 1.9.9 2.8 2.7 3.2-1.8.4-2.45 1.3-2.7 3.2-.25-1.9-.9-2.8-2.7-3.2 1.8-.4 2.45-1.3 2.7-3.2Z" />
    </>
  ),
  comic: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v8a1.5 1.5 0 0 1-1.5 1.5H12l-4.6 3.8v-3.8H5.5A1.5 1.5 0 0 1 4 13.5Z" />
      <path d="M8 9.5h8M8 12h5" />
    </>
  ),
  air: (
    <>
      <path d="M3 8h9.5a2.5 2.5 0 1 0-2.4-3.2" />
      <path d="M2 12.5h13.5a2.5 2.5 0 1 1-2.4 3.2" />
      <path d="M3 17h6" />
    </>
  ),
  "hacker-news": (
    <>
      <path d="M5 5l6 7-6 7" />
      <path d="M13 19h6" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6" />
    </>
  ),
  aurora: (
    <>
      <path d="M3 15c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0 2.8-1.8 3.5-1.2" />
      <path d="M3 19c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0 2.8-1.8 3.5-1.2" />
      <path d="M17.5 3.5c.2 1.6.8 2.4 2.3 2.8-1.5.4-2.1 1.2-2.3 2.8-.2-1.6-.8-2.4-2.3-2.8 1.5-.4 2.1-1.2 2.3-2.8Z" />
      <circle cx="6.5" cy="6" r="0.7" fill="currentColor" stroke="none" />
    </>
  ),
  art: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="1.5" />
      <circle cx="15" cy="9.6" r="1.3" />
      <path d="M5 17.5 10 12l3 2.6 2.4-1.9L19 17.5" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 17.8h2" />
    </>
  ),
  bolt: <path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12L13 3Z" />,
};

interface DashboardIconProps {
  /** Which glyph to draw. Defaults to the clover brand mark; widget
   * headers pass their module's glyph. */
  name?: DashboardIconName;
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
 * The one icon component: a named glyph at a scale size, consistent
 * stroke, currentColor. Widget headers render this instead of
 * inline SVG.
 */
export const DashboardIcon: React.FC<DashboardIconProps> = ({
  name = "clover",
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
      {name === "clover" ? (
        CLOVER_PATHS
      ) : (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {STROKE_GLYPHS[name]}
        </g>
      )}
    </svg>
  );
};
