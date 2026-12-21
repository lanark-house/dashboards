import React from "react";
import { GRID_COLS, GRID_ROWS } from "../../lib/grid/types";

interface StandardFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * The 9:16 portrait frame: a strict GRID_COLS x GRID_ROWS CSS grid
 * (12px gutters, 16px outer padding) that fills its container with no
 * scrolling or clipping.
 */
export const StandardFrame: React.FC<StandardFrameProps> = ({
  children,
  className = "",
}) => {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        padding: "16px",
        display: "grid",
        gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${GRID_ROWS}, minmax(0, 1fr))`,
        gap: "12px",
        overflow: "hidden",
        position: "relative",
      }}
      className={className}
    >
      {children}
    </div>
  );
};
