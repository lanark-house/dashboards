"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";

type RegisterChip = (chip: HTMLElement) => () => void;

const SheetContext = createContext<RegisterChip | null>(null);

/** Writes the card's size and the chip's offset within it onto the
 * chip, so its rim lines up with the card's (see .glass-chip). */
function alignToSheet(card: HTMLElement, chip: HTMLElement): void {
  const sheet = card.getBoundingClientRect();
  const box = chip.getBoundingClientRect();
  chip.style.setProperty("--sheet-w", `${sheet.width}px`);
  chip.style.setProperty("--sheet-h", `${sheet.height}px`);
  chip.style.setProperty("--sheet-x", `${sheet.left - box.left}px`);
  chip.style.setProperty("--sheet-y", `${sheet.top - box.top}px`);
}

/**
 * A rim card: one sheet of frosted glass. The chips inside it are
 * measured against the card's box, so the rim gradient runs
 * continuously across the card and its tiles.
 */
export const GlassCard: React.FC<React.ComponentPropsWithoutRef<"section">> = ({
  className = "",
  children,
  ...rest
}) => {
  const cardRef = useRef<HTMLElement>(null);
  const chips = useRef(new Set<HTMLElement>());
  const observer = useRef<ResizeObserver | null>(null);

  // Chips register from their own layout effects, which run before
  // the card's, so the observer is created by whichever comes first.
  const observe = useCallback((element: HTMLElement) => {
    observer.current ??= new ResizeObserver(() => {
      const card = cardRef.current;
      if (!card) return;
      for (const chip of chips.current) alignToSheet(card, chip);
    });
    observer.current.observe(element);
  }, []);

  const register = useCallback<RegisterChip>(
    (chip) => {
      chips.current.add(chip);
      observe(chip);
      return () => {
        chips.current.delete(chip);
        observer.current?.unobserve(chip);
      };
    },
    [observe],
  );

  useLayoutEffect(() => {
    if (cardRef.current) observe(cardRef.current);
    return () => {
      observer.current?.disconnect();
      observer.current = null;
    };
  }, [observe]);

  return (
    <SheetContext value={register}>
      <section ref={cardRef} className={`froggy-glass-card ${className}`} {...rest}>
        {children}
      </section>
    </SheetContext>
  );
};

interface GlassChipProps {
  className?: string;
  children: React.ReactNode;
  ref?: React.RefObject<HTMLDivElement | null>;
}

/** An interior tile of a GlassCard, cut from the card's own sheet. */
export const GlassChip: React.FC<GlassChipProps> = ({
  className = "",
  children,
  ref,
}) => {
  const ownRef = useRef<HTMLDivElement>(null);
  const chipRef = ref ?? ownRef;
  const register = useContext(SheetContext);

  useLayoutEffect(() => {
    const chip = chipRef.current;
    if (!chip || !register) return;
    return register(chip);
  }, [chipRef, register]);

  return (
    <div ref={chipRef} className={`glass-chip ${className}`}>
      {children}
    </div>
  );
};
