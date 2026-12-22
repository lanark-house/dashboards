import { NextResponse } from "next/server";

import { WIDGET_REGISTRY } from "@/lib/widgets/registry";

/**
 * The machine-readable widget catalog: every registered widget with
 * the footprints it may occupy, so an agent composing a swap knows
 * what exists and at what sizes before it posts to
 * /api/widgets/composition.
 */
export async function GET() {
  const widgets = Object.values(WIDGET_REGISTRY).map((definition) => ({
    widgetId: definition.widgetId,
    footprints: definition.footprints,
    heightBehaviour: definition.heightBehaviour,
    persistence: definition.persistence,
    refreshIntervalMs: definition.refreshIntervalMs,
    fallback: definition.fallback,
  }));
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data: { widgets },
  });
}
