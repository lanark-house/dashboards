import { NextResponse } from "next/server";
import { getCommunityEvents } from "@/lib/community-events";

/**
 * The aggregated community events feed: every configured source
 * (COMMUNITY_EVENT_SOURCES) merged server-side into one list of
 * upcoming events for the Row 4 card. Answers the standard
 * envelope; unavailable only when no source has ever answered —
 * a failed refresh over a good cache answers success with the
 * last read marked stale and its original fetchedAt.
 */
export async function GET() {
  const data = await getCommunityEvents();
  if (!data) {
    return NextResponse.json({
      status: "unavailable",
      timestamp: new Date().toISOString(),
      data: null,
    });
  }
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data,
  });
}
