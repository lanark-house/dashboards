import { NextResponse } from "next/server";

import { getCompositionStore } from "@/lib/composition/store";
import { validateComposition } from "@/lib/composition/validate";
import type { CompositionItem } from "@/lib/masonry/types";
import { DEFAULT_COMPOSITION } from "@/lib/widgets/config";

/**
 * The composition swap surface. GET reports the stored override (or
 * null) alongside the effective composition the page will render.
 * POST replaces the whole widget set, but only after the swap gate
 * accepts it: every item must select a registered widget at a
 * declared footprint, and the masonry packer must prove the set fits
 * the frame with the fill complete — a rejected swap changes
 * nothing. DELETE clears the override, restoring the default
 * composition.
 */
export async function GET() {
  const stored = await getCompositionStore().get();
  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data: {
      composition: stored,
      effective: stored ?? DEFAULT_COMPOSITION,
      source: stored === null ? "default" : "stored",
    },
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

  const items =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as { items?: unknown }).items
      : undefined;
  const errors = validateComposition(items);
  if (errors.length > 0) {
    return NextResponse.json(
      { status: "error", error: errors.join("; "), errors },
      { status: 400 },
    );
  }

  const stored = await getCompositionStore().set(items as CompositionItem[]);
  return NextResponse.json({
    status: "success",
    data: { composition: stored },
  });
}

export async function DELETE() {
  await getCompositionStore().clear();
  return NextResponse.json({
    status: "success",
    data: { composition: null },
  });
}
