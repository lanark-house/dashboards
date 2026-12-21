import { NextResponse } from "next/server";

import {
  getAlertStore,
  isValidSeverity,
  type NewAlert,
} from "@/lib/alerts/store";

export async function GET() {
  const alerts = await getAlertStore().list();
  return NextResponse.json({ status: "success", data: { alerts } });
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

  const input = (body ?? {}) as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title === "") {
    return NextResponse.json(
      { status: "error", error: "title is required" },
      { status: 400 },
    );
  }
  if (!isValidSeverity(input.severity)) {
    return NextResponse.json(
      {
        status: "error",
        error: 'severity must be one of "critical", "warning", "info"',
      },
      { status: 400 },
    );
  }
  const ttlSeconds =
    typeof input.ttlSeconds === "number" && input.ttlSeconds > 0
      ? Math.floor(input.ttlSeconds)
      : 900;

  const alert: NewAlert = {
    id: typeof input.id === "string" ? input.id : undefined,
    title,
    detail: typeof input.detail === "string" ? input.detail : undefined,
    severity: input.severity,
    source: typeof input.source === "string" ? input.source : undefined,
    priority:
      typeof input.priority === "number" ? input.priority : undefined,
    ttlSeconds,
  };

  const created = await getAlertStore().push(alert);
  return NextResponse.json(
    { status: "success", data: { alert: created } },
    { status: 201 },
  );
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const store = getAlertStore();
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
