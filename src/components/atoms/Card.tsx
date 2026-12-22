import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const Card: React.FC<CardProps> = ({ children, className = "", style }) => {
  return (
    <div
      style={{
        backgroundColor: "color-mix(in srgb, var(--surface-card) 65%, transparent)",
        borderColor: "var(--surface-border)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderRadius: "1rem",
        padding: "1.25rem",
        boxShadow: "0 4px 20px -2px rgb(0 0 0 / 0.06)",
        backdropFilter: "blur(8px)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        height: "100%",
        overflow: "hidden",
        ...style,
      }}
      className={className}
    >
      {children}
    </div>
  );
};
