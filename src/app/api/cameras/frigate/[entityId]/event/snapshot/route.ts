import { NextResponse } from "next/server";

import { fetchEventSnapshot, getEvent } from "@/lib/frigate";
import { FRIGATE_TILES } from "@/lib/grid/config";

// One event's recorded snapshot, proxied from Frigate. The event
// is looked up first and must belong to the tile's camera, so
// this route cannot be used as a general Frigate proxy.
const TILES = new Map(FRIGATE_TILES.map((tile) => [tile.entityId, tile]));

export async function GET(
  request: Request,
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
  const eventId = new URL(request.url).searchParams.get("event");
  if (!eventId || eventId.length > 64 || /[\s/\\]/.test(eventId)) {
    return NextResponse.json(
      { status: "error", error: "event id required" },
      { status: 400 },
    );
  }
  const found = await getEvent(eventId);
  if (!found || found.camera !== tile.frigateName) {
    return NextResponse.json(
      { status: "error", error: "event not found for this camera" },
      { status: 404 },
    );
  }
  const snapshot = await fetchEventSnapshot(eventId);
  if (!snapshot) {
    return NextResponse.json(
      { status: "unavailable", data: null },
      { status: 502 },
    );
  }
  return new Response(snapshot.body, {
    headers: {
      "Content-Type": snapshot.contentType,
      "Cache-Control": "no-store",
    },
  });
}
