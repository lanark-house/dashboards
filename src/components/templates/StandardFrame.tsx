import React from "react";

interface StandardFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * The 9:16 portrait frame: a positioned surface the masonry layout
 * renders into. Children are placed by the layout layer as
 * absolutely positioned boxes whose coordinates are percentages of
 * this frame's content box, so the frame itself carries no track
 * template and never scrolls.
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
        padding: "10px",
        overflow: "hidden",
        position: "relative",
      }}
      className={className}
    >
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        {children}
      </div>
    </div>
  );
};
