import { NextResponse } from "next/server";

import { BUILTIN_PHOTOS, parsePhotoManifest } from "@/lib/photos/catalog";

/**
 * Serves the photo-frame catalog. When PHOTOS_MANIFEST_URL points at
 * a JSON manifest ([{ id, title, series, src, credit? }]) that loads
 * cleanly, it wins; otherwise the built-in botanical artworks are
 * served so the frame never shows a broken image.
 */
export async function GET() {
  const manifestUrl = process.env.PHOTOS_MANIFEST_URL;
  if (manifestUrl) {
    try {
      const res = await fetch(manifestUrl, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const photos = parsePhotoManifest(await res.json());
        if (photos !== null) {
          return NextResponse.json({
            status: "success",
            data: { photos, source: "manifest" },
          });
        }
      }
    } catch {
      // Fall through to the built-in catalog.
    }
  }
  return NextResponse.json({
    status: "success",
    data: { photos: BUILTIN_PHOTOS, source: "builtin" },
  });
}
