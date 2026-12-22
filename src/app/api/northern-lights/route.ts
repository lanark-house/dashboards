import { NextResponse } from "next/server";
import { getNorthernLights } from "@/lib/northern-lights";

export async function GET() {
  const data = await getNorthernLights();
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
