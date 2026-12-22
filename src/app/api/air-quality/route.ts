import { NextResponse } from "next/server";
import { getAirQuality } from "@/lib/air-quality";

export async function GET() {
  const data = await getAirQuality();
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
