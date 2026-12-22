import React from "react";

interface TypographyProps {
  variant?: "h1" | "h2" | "h3" | "body" | "caption" | "metric";
  children: React.ReactNode;
  className?: string;
}

export const Typography: React.FC<TypographyProps> = ({
  variant = "body",
  children,
  className = "",
}) => {
  const baseStyles = "text-ink-primary tracking-normal";
  const variants = {
    h1: "font-serif-display text-4xl font-normal text-ink-primary tracking-tight",
    h2: "font-serif-display text-2xl font-semibold text-ink-primary",
    h3: "font-sans text-lg font-medium text-ink-muted",
    body: "font-sans text-base text-ink-primary font-normal leading-relaxed",
    caption: "font-sans text-xs font-semibold text-ink-muted uppercase tracking-widest",
    metric: "font-serif-display text-4xl font-semibold text-pastel-terracotta tracking-tight tabular-nums",
  };

  return <p className={`${baseStyles} ${variants[variant]} ${className}`}>{children}</p>;
};
