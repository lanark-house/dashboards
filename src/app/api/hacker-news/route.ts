import { NextResponse } from "next/server";
import { getHackerNewsData } from "@/lib/hacker-news";

export async function GET() {
  const data = await getHackerNewsData();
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
