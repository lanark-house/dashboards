import React from "react";
import { DegradedPlaceholder } from "../atoms/DegradedPlaceholder";

interface WidgetErrorBoundaryProps {
  /** Widget identifier, used in the console log when a render fails. */
  name: string;
  /** Placeholder label shown while the widget is isolated. */
  label?: string;
  /** Rendered in place of the degraded placeholder when given. */
  fallback?: React.ReactNode;
  /** Delay before each retry; defaults to one minute. */
  retryMs?: number;
  children: React.ReactNode;
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
}

/** Delay before a failed widget is retried, so a transient render
 * error on an unattended display heals itself on the poll cadence. */
const RETRY_MS = 60_000;

/**
 * Isolates a throwing widget to its own grid cell: the cell renders
 * the degraded placeholder while every other widget carries on, and
 * the boundary retries the widget after a delay instead of leaving
 * the cell degraded until the next page load.
 */
export class WidgetErrorBoundary extends React.Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  state: WidgetErrorBoundaryState = { hasError: false };
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  static getDerivedStateFromError(error: Error): WidgetErrorBoundaryState {
    void error;
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error(
      `Widget "${this.props.name}" failed to render and was isolated:`,
      error,
    );
    if (this.retryTimer === null) {
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        this.setState({ hasError: false });
      }, this.props.retryMs ?? RETRY_MS);
      // A pending retry must never hold a test runner or server open.
      const timer = this.retryTimer as unknown as { unref?: () => void };
      if (typeof timer.unref === "function") timer.unref();
    }
  }

  componentWillUnmount(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) return this.props.fallback;
      return (
        <DegradedPlaceholder
          label={this.props.label ?? "Widget resting"}
          className="w-full h-full"
        />
      );
    }
    return this.props.children;
  }
}
