import { NextResponse } from "next/server";

/**
 * No work-performance source is wired: nothing in this deployment
 * reads GitLab, CI, or host metrics. The endpoint reports
 * unavailable — the shape the home-assistant route uses for the
 * same situation — and the widget rests on its degraded placard
 * rather than presenting invented vitals as live.
 */
export async function GET() {
  return NextResponse.json({
    status: "unavailable",
    timestamp: new Date().toISOString(),
    data: null,
  });
}
