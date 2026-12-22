import { NextResponse } from "next/server";

import { getEphemeralWidgetStore } from "@/lib/ephemeral/store";
import { parseEphemeralWidget } from "@/lib/ephemeral/widget";

/**
 * Ephemeral widgets are pushed by agents and rendered in the dynamic
 * bottom zone until they expire. GET lists the active (unexpired)
 * widgets, POST validates and stores one (an existing id is
 * replaced), and DELETE removes one by id or all of them.
 */
export async function GET() {
  const widgets = await getEphemeralWidgetStore().list();
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data: { widgets },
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

  const result = parseEphemeralWidget(body);
  if ("errors" in result) {
    return NextResponse.json(
      {
        status: "error",
        error: result.errors.join("; "),
        errors: result.errors,
      },
      { status: 400 },
    );
  }

  const stored = await getEphemeralWidgetStore().push(result.widget);
  return NextResponse.json(
    { status: "success", data: { widget: stored } },
    { status: 201 },
  );
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const store = getEphemeralWidgetStore();
  if (id !== null) {
    const removed = await store.remove(id);
    return NextResponse.json({
      status: "success",
      data: { removed: removed ? 1 : 0 },
    });
  }
  await store.clear();
  return NextResponse.json({ status: "success", data: { removed: "all" } });
}
