import React from "react";

interface BadgeProps {
  label: string;
  variant?: "success" | "warning" | "error" | "neutral";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = "neutral",
  className = "",
}) => {
  const styles = {
    success: "bg-accent-status-ok/15 text-accent-status-ok border-accent-status-ok/30",
    warning: "bg-accent-status-warn/15 text-accent-status-warn border-accent-status-warn/30",
    error: "bg-pastel-rose/20 text-pastel-rose-deep border-pastel-rose/40",
    neutral: "bg-ink-primary/10 text-ink-primary border-ink-primary/20",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-pill text-xs font-medium tracking-wide border ${styles[variant]} ${className}`}
    >
      {label}
    </span>
  );
};
