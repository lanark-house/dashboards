import React from "react";
import { describe, expect, it, vi } from "vitest";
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

  it("renders a caller's fallback instead of the placeholder", () => {
    const fallback = React.createElement("section", null, "resting");
    const boundary = new WidgetErrorBoundary({
      name: "broken",
      fallback,
      children: null,
    });
    boundary.state = { hasError: true };
    expect(boundary.render()).toBe(fallback);
  });

  it("retries on every failure, at the caller's cadence", () => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const boundary = new WidgetErrorBoundary({
      name: "broken",
      retryMs: 500,
      children: null,
    });
    const setState = vi.spyOn(boundary, "setState").mockReturnValue();
    boundary.componentDidCatch(new Error("first"));
    vi.advanceTimersByTime(499);
    expect(setState).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(setState).toHaveBeenLastCalledWith({ hasError: false });
    boundary.componentDidCatch(new Error("second"));
    vi.advanceTimersByTime(500);
    expect(setState).toHaveBeenCalledTimes(2);
    log.mockRestore();
    vi.useRealTimers();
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
