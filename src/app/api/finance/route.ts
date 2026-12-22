import { NextResponse } from "next/server";

import { getFinanceStore, parseFinancePayload } from "@/lib/finance/store";

/**
 * The finance payload is pushed by an agent or integration; there is
 * no built-in payload. GET returns the current payload, or null data
 * when nothing has been pushed — the widget degrades calmly on null.
 */
export async function GET() {
  const data = await getFinanceStore().get();
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "error", error: "Request body must be JSON" },
      { status: 400 },
    );
  }

  const payload = parseFinancePayload(body);
  if (payload === null) {
    return NextResponse.json(
      {
        status: "error",
        error:
          "payload requires finite portfolioValue, dayChange and dayChangePercent numbers, marketStatus \"OPEN\" or \"OFFLINE\", and a sparkline array of finite numbers",
      },
      { status: 400 },
    );
  }

  const stored = await getFinanceStore().set(payload);
  return NextResponse.json(
    { status: "success", data: stored },
    { status: 201 },
  );
}

export async function DELETE() {
  await getFinanceStore().clear();
  return NextResponse.json({ status: "success", data: { cleared: true } });
}
