import { NextResponse } from "next/server";
import { getAirQuality } from "@/lib/air-quality";
import { getAqhiData } from "@/lib/home-assistant";

export async function GET() {
  const [us, aqhi] = await Promise.all([getAirQuality(), getAqhiData()]);
  if (!us && !aqhi) {
    return NextResponse.json({
      status: "unavailable",
      timestamp: new Date().toISOString(),
      data: null,
    });
  }
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data: { us, aqhi },
  });
}
