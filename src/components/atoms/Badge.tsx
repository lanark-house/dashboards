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
    success: "bg-pastel-frog/15 text-pastel-frog-deep border-pastel-frog/30",
    warning: "bg-pastel-terracotta/15 text-pastel-terracotta-deep border-pastel-terracotta/30",
    error: "bg-pastel-rose/20 text-pastel-rose-deep border-pastel-rose/40",
    neutral: "bg-ink-primary/10 text-ink-primary border-ink-primary/20",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium tracking-wide border ${styles[variant]} ${className}`}
    >
      {label}
    </span>
  );
};
