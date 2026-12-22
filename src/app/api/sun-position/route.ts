import { NextResponse } from "next/server";
import { getSunPositionData } from "@/lib/home-assistant";

export async function GET() {
  const data = await getSunPositionData();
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
