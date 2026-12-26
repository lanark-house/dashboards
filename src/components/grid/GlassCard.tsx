"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";

import { sheetProperties } from "../../lib/grid/sheet";

type RegisterRim = (element: HTMLElement) => () => void;

const SheetContext = createContext<RegisterRim | null>(null);

/** Writes the frame's size and origin, relative to each element, onto
 * the elements, so their rims and glow are slices of one frame-sized
 * sheet. */
function alignToSheet(frame: HTMLElement, elements: Iterable<HTMLElement>): void {
  const sheet = frame.getBoundingClientRect();
  const measured = Array.from(
    elements,
    (element) =>
      [element, sheetProperties(sheet, element.getBoundingClientRect())] as const,
  );
  for (const [element, properties] of measured) {
    for (const [name, value] of Object.entries(properties)) {
      element.style.setProperty(name, value);
    }
  }
}

/** Joins an element to the frame's sheet while it is mounted. Outside
 * a GlassFrame the element's rim spans its own box. */
function useRimSheet(ref: React.RefObject<HTMLElement | null>): void {
  const register = useContext(SheetContext);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !register) return;
    return register(element);
  }, [ref, register]);
}

/**
 * The grid frame, and the one sheet every rim border and glow is cut from.
 * Each GlassCard and GlassChip inside registers here and is measured
 * against the frame's box, so the colour of its light follows from
 * where the element sits on the screen.
 */
export const GlassFrame: React.FC<{
  children: React.ReactNode;
  dataDay?: boolean;
}> = ({ children, dataDay }) => {
  const frameRef = useRef<HTMLElement>(null);
  const elements = useRef(new Set<HTMLElement>());
  const observer = useRef<ResizeObserver | null>(null);

  // Cards and chips register from their own layout effects, which run
  // before the frame's, so the observer is created by whichever comes
  // first. Any observed box changing realigns them all.
  const observe = useCallback((element: HTMLElement) => {
    observer.current ??= new ResizeObserver(() => {
      if (frameRef.current) alignToSheet(frameRef.current, elements.current);
    });
    observer.current.observe(element);
  }, []);

  const register = useCallback<RegisterRim>(
    (element) => {
      elements.current.add(element);
      observe(element);
      return () => {
        elements.current.delete(element);
        observer.current?.unobserve(element);
      };
    },
    [observe],
  );

  useLayoutEffect(() => {
    if (frameRef.current) observe(frameRef.current);
    return () => {
      observer.current?.disconnect();
      observer.current = null;
    };
  }, [observe]);

  return (
    <SheetContext value={register}>
      <main
        ref={frameRef}
        className="dashboard-grid"
        data-day={dataDay ? "true" : undefined}
      >
        {children}
      </main>
    </SheetContext>
  );
};

/** A rim card: a pane of frosted glass whose border and glow show its
 * slice of the frame's sheet. */
export const GlassCard: React.FC<React.ComponentPropsWithoutRef<"section">> = ({
  className = "",
  children,
  ...rest
}) => {
  const cardRef = useRef<HTMLElement>(null);
  useRimSheet(cardRef);

  return (
    <section ref={cardRef} className={`froggy-glass-card ${className}`} {...rest}>
      {children}
    </section>
  );
};

interface GlassChipProps {
  className?: string;
  children: React.ReactNode;
  ref?: React.RefObject<HTMLDivElement | null>;
}

/** An interior tile of a GlassCard, its border cut from the same
 * frame-wide sheet as the card's. */
export const GlassChip: React.FC<GlassChipProps> = ({
  className = "",
  children,
  ref,
}) => {
  const ownRef = useRef<HTMLDivElement>(null);
  const chipRef = ref ?? ownRef;
  useRimSheet(chipRef);

  return (
    <div ref={chipRef} className={`glass-chip ${className}`}>
      {children}
    </div>
  );
};
