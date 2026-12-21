import { NextResponse } from "next/server";
import { getHomeData } from "@/lib/home-assistant";

export async function GET() {
  const data = await getHomeData();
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
