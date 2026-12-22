import React from "react";
import { describe, expect, it } from "vitest";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

describe("WidgetErrorBoundary", () => {
  it("derives the isolated state from a render error", () => {
    expect(
      WidgetErrorBoundary.getDerivedStateFromError(new Error("boom")),
    ).toEqual({ hasError: true });
  });

  it("renders its children while healthy", () => {
    const boundary = new WidgetErrorBoundary({
      name: "healthy",
      children: React.createElement("p", null, "healthy content"),
    });
    expect(boundary.render()).toBe(boundary.props.children);
  });

  it("renders the degraded placeholder in its cell once isolated", () => {
    const boundary = new WidgetErrorBoundary({
      name: "broken",
      label: "Broken widget resting",
      children: React.createElement("p", null, "never seen"),
    });
    boundary.state = { hasError: true };
    const rendered = boundary.render() as React.ReactElement;
    expect(rendered.type).toBe(DegradedPlaceholder);
    expect(rendered.props).toMatchObject({
      label: "Broken widget resting",
      className: "w-full h-full",
    });
  });

  it("falls back to the default resting label", () => {
    const boundary = new WidgetErrorBoundary({
      name: "broken",
      children: null,
    });
    boundary.state = { hasError: true };
    const rendered = boundary.render() as React.ReactElement;
    expect(rendered.type).toBe(DegradedPlaceholder);
    expect(rendered.props).toMatchObject({ label: "Widget resting" });
  });
});
