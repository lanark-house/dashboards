import { NextResponse } from "next/server";

import { getLatestPersonEvent } from "@/lib/frigate";
import { FRIGATE_TILES } from "@/lib/grid/config";

// The latest person event for one configured tile camera, read
// from Frigate by the server. Like the still proxy, this route
// serves only the cameras the grid is configured to show.
const TILES = new Map(FRIGATE_TILES.map((tile) => [tile.entityId, tile]));

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ entityId: string }> },
) {
  const { entityId } = await params;
  const tile = TILES.get(entityId);
  if (!tile) {
    return NextResponse.json(
      { status: "error", error: "camera not configured" },
      { status: 400 },
    );
  }
  const event = await getLatestPersonEvent(tile.frigateName);
  if (!event) {
    return NextResponse.json({
      status: "unavailable",
      timestamp: new Date().toISOString(),
      data: null,
    });
  }
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data: { eventId: event.id, startTime: event.startTime },
  });
}
