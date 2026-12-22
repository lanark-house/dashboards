"use client";

import React, { useState } from "react";
import { StandardWidget, type WidgetSize } from "../templates/StandardWidget";
import { CloverIcon } from "../atoms/CloverIcon";
import type {
  EphemeralAccent,
  EphemeralSize,
  EphemeralWidget,
} from "@/lib/ephemeral/widget";

/**
 * Aspect ratio of the image well per footprint. The well is sized
 * from the widget's own declared size, not from the card's height:
 * at the frame's fixed 9:16 geometry each ratio keeps the well plus
 * the caption inside the footprint's body budget (a two-row card
 * body fits roughly 185px of well at its content width).
 */
const IMAGE_WELL_RATIO: Record<EphemeralSize, string> = {
  "2x1": "6 / 1",
  "2x2": "5 / 3",
  "3x2": "5 / 2",
  "6x2": "5 / 1",
};

const ACCENT_ICON_CLASS: Record<EphemeralAccent, string> = {
  frog: "text-pastel-frog-deep",
  sun: "text-pastel-sun-deep",
  sky: "text-pastel-sky",
  lavender: "text-pastel-lavender",
  peach: "text-pastel-peach",
};

const ACCENT_BAR_CLASS: Record<EphemeralAccent, string> = {
  frog: "bg-pastel-frog",
  sun: "bg-pastel-sun",
  sky: "bg-pastel-sky",
  lavender: "bg-pastel-lavender",
  peach: "bg-pastel-peach",
};

/**
 * Renders one inline span of the markdown subset: `**bold**` becomes
 * a <strong>, everything else is plain text. Content only ever
 * reaches the page as React text nodes, so markup in the payload is
 * shown literally instead of being interpreted.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

/**
 * The safe markdown subset for ephemeral widgets: blank-line
 * separated blocks, `#` / `##` headings, `- ` bullet lists, and
 * paragraphs, with `**bold**` as the only inline form. There is no
 * HTML path: nothing is injected as markup.
 */
const MarkdownBody: React.FC<{ text: string }> = ({ text }) => {
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block !== "");

  return (
    <div className="flex flex-col gap-1.5 overflow-hidden p-1">
      {blocks.map((block, blockIndex) => {
        const lines = block
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line !== "");
        if (lines.length > 0 && lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={blockIndex} className="flex flex-col gap-1">
              {lines.map((line, lineIndex) => (
                <li
                  key={lineIndex}
                  className="font-sans text-sm text-ink-primary leading-snug"
                >
                  {renderInline(line.slice(2), `${blockIndex}-${lineIndex}`)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.startsWith("## ")) {
          return (
            <p
              key={blockIndex}
              className="font-serif-display text-base font-semibold text-ink-primary"
            >
              {renderInline(block.slice(3), `${blockIndex}`)}
            </p>
          );
        }
        if (block.startsWith("# ")) {
          return (
            <p
              key={blockIndex}
              className="font-serif-display text-lg font-semibold text-ink-primary"
            >
              {renderInline(block.slice(2), `${blockIndex}`)}
            </p>
          );
        }
        return (
          <p
            key={blockIndex}
            className="font-sans text-sm text-ink-primary leading-snug"
          >
            {renderInline(block.replace(/\n/g, " "), `${blockIndex}`)}
          </p>
        );
      })}
    </div>
  );
};

interface EphemeralAgentWidgetProps {
  widget: EphemeralWidget;
  size?: WidgetSize;
}

/**
 * Renders one agent-pushed ephemeral widget inside StandardWidget.
 * The four kinds are declarative data only: a metric readout, a
 * string list, the safe markdown subset, or an http(s) image. A
 * payload that cannot render (for example an image that fails to
 * load) degrades to the standard placeholder.
 */
export const EphemeralAgentWidget: React.FC<EphemeralAgentWidgetProps> = ({
  widget,
  size = "medium",
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const accentBar = ACCENT_BAR_CLASS[widget.accent];

  return (
    <StandardWidget
      title={widget.title}
      size={size}
      degraded={widget.kind === "image" && imageFailed}
      icon={
        <CloverIcon
          className={`w-4 h-4 ${ACCENT_ICON_CLASS[widget.accent]}`}
        />
      }
    >
      {widget.kind === "metric" && (
        <div className="flex flex-col justify-center gap-1 p-1 h-full">
          <span className={`h-1 w-10 rounded-full ${accentBar}`} />
          <span className="font-sans text-xs uppercase text-ink-muted font-semibold tracking-wider">
            {widget.payload.label}
          </span>
          <div className="font-serif-display text-3xl font-semibold tabular-nums text-ink-primary">
            {widget.payload.value}
          </div>
          {widget.payload.subtext && (
            <span className="font-sans text-xs text-ink-muted">
              {widget.payload.subtext}
            </span>
          )}
        </div>
      )}

      {widget.kind === "list" && (
        <ul className="flex flex-col gap-1.5 p-1 overflow-hidden">
          {widget.payload.items.map((item, index) => (
            <li
              key={index}
              className="flex items-center gap-2 font-sans text-sm text-ink-primary"
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${accentBar}`} />
              <span className="leading-snug">{item}</span>
            </li>
          ))}
        </ul>
      )}

      {widget.kind === "markdown" && (
        <MarkdownBody text={widget.payload.text} />
      )}

      {widget.kind === "image" && (
        <figure
          style={{
            margin: 0,
            width: "100%",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: "100%",
              aspectRatio: IMAGE_WELL_RATIO[widget.size],
              borderRadius: "0.5rem",
              overflow: "hidden",
              backgroundColor: "var(--surface-canvas)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={widget.payload.url}
              alt={widget.payload.alt ?? widget.title}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
              onError={() => setImageFailed(true)}
            />
          </div>
          {widget.payload.caption && (
            <figcaption
              className="font-sans text-xs text-ink-muted truncate"
              style={{ paddingTop: "0.4rem" }}
            >
              {widget.payload.caption}
            </figcaption>
          )}
        </figure>
      )}
    </StandardWidget>
  );
};
