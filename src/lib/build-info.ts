// Server-side build identity. The Next.js build ID is written to
// .next/BUILD_ID at build time and changes on every build; it is read
// once and cached for the life of the server process. When the file
// cannot be read, getBuildId returns null and callers report the
// build as unknown rather than inventing a value.

import { readFileSync } from "node:fs";
import path from "node:path";

let cached: string | null | undefined;

export function getBuildId(): string | null {
  if (cached === undefined) {
    try {
      const raw = readFileSync(
        path.join(process.cwd(), ".next", "BUILD_ID"),
        "utf8",
      );
      cached = raw.trim() || null;
    } catch {
      cached = null;
    }
  }
  return cached;
}
