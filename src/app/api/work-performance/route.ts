import { NextResponse } from "next/server";

/**
 * No live source is wired for work performance: there is no
 * GitLab/SigNoz integration behind this route yet. GET answers
 * unavailable with null data — the widget degrades calmly on null
 * rather than presenting invented numbers as live telemetry.
 */
export async function GET() {
  return NextResponse.json({
    status: "unavailable",
    timestamp: new Date().toISOString(),
    data: null,
  });
}
