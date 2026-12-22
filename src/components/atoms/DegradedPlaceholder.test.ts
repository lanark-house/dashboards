import React from "react";
import { describe, expect, it } from "vitest";

import { DegradedPlaceholder } from "./DegradedPlaceholder";

function render(props: Parameters<typeof DegradedPlaceholder>[0]) {
  return DegradedPlaceholder(props) as React.ReactElement<{
    children?: React.ReactNode;
    className?: string;
    "data-variant"?: string;
  }>;
}

function findImg(
  node: React.ReactNode,
): React.ReactElement<{ src?: string; className?: string }> | null {
  if (!React.isValidElement(node)) return null;
  const element = node as React.ReactElement<{
    src?: string;
    className?: string;
    children?: React.ReactNode;
  }>;
  if (element.type === "img") return element;
  const children = React.Children.toArray(element.props.children ?? []);
  for (const child of children) {
    const found = findImg(child);
    if (found) return found;
  }
  return null;
}

function textContent(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (!React.isValidElement(node)) return "";
  const element = node as React.ReactElement<{
    children?: React.ReactNode;
  }>;
  return React.Children.toArray(element.props.children ?? [])
    .map(textContent)
    .join(" ");
}

describe("DegradedPlaceholder", () => {
  it("renders the standard vertical variant by default", () => {
    const rendered = render({});
    expect(rendered.props["data-variant"]).toBe("standard");
    expect(rendered.props.className).toContain("flex-col");
    expect(rendered.props.className).not.toContain("border-dashed");
    expect(textContent(rendered)).toContain("No data right now");
  });

  it("uses the normalized WebP sleepy frog, never the full-size JPEG", () => {
    const img = findImg(render({}));
    expect(img?.props.src).toBe("/froggy/webp/icon-sleepy-frog.webp");
    expect(img?.props.className).toContain("w-16");
  });

  it("renders the compact horizontal variant with a small framed thumbnail", () => {
    const rendered = render({ variant: "compact", title: "Weather" });
    expect(rendered.props["data-variant"]).toBe("compact");
    expect(rendered.props.className).toContain("items-center");
    expect(rendered.props.className).not.toContain("border-dashed");
    const img = findImg(rendered);
    expect(img?.props.className).toContain("w-8");
    expect(img?.props.className).toContain("h-8");
    expect(textContent(rendered)).toContain("Weather");
    expect(textContent(rendered)).toContain("Feed paused");
  });

  it("treats the legacy compact flag and label as the compact variant and status", () => {
    const rendered = render({ compact: true, label: "Sensor resting" });
    expect(rendered.props["data-variant"]).toBe("compact");
    expect(textContent(rendered)).toContain("Sensor resting");
  });

  it("shows a last-known line only when one is supplied", () => {
    expect(textContent(render({}))).not.toContain("Last updated");
    expect(
      textContent(render({ lastKnown: "Last updated 14:32" })),
    ).toContain("Last updated 14:32");
    expect(
      textContent(
        render({ variant: "compact", lastKnown: "Last updated 14:32" }),
      ),
    ).toContain("Last updated 14:32");
  });
});
