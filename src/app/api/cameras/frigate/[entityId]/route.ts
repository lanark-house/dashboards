import { NextResponse } from "next/server";
import { fetchCameraStill } from "@/lib/home-assistant";
import { FRIGATE_TILES } from "@/lib/grid/config";

// The still proxy serves only the cameras the grid is configured
// to show — it is not a general Home Assistant proxy, and the
// token never leaves the server.
const ALLOWED = new Set(FRIGATE_TILES.map((tile) => tile.entityId));

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ entityId: string }> },
) {
  const { entityId } = await params;
  if (!ALLOWED.has(entityId)) {
    return NextResponse.json(
      { status: "error", error: "camera not configured" },
      { status: 400 },
    );
  }
  const still = await fetchCameraStill(entityId);
  if (!still) {
    return NextResponse.json(
      { status: "unavailable", data: null },
      { status: 502 },
    );
  }
  return new Response(still.body, {
    headers: {
      "Content-Type": still.contentType,
      "Cache-Control": "no-store",
    },
  });
}
