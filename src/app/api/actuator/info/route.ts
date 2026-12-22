import { NextResponse } from "next/server";
import { getBuildId } from "@/lib/build-info";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      status: "success",
      timestamp: new Date().toISOString(),
      data: { buildId: getBuildId() },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
