import { beforeEach, describe, expect, it, vi } from "vitest";

const readFileSync = vi.fn();

vi.mock("node:fs", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs")>();
  return { ...original, readFileSync };
});

describe("getBuildId", () => {
  beforeEach(() => {
    vi.resetModules();
    readFileSync.mockReset();
  });

  it("reads, trims, and caches the build ID", async () => {
    readFileSync.mockReturnValue("  build-abc\n");
    const { getBuildId } = await import("./build-info");
    expect(getBuildId()).toBe("build-abc");
    expect(getBuildId()).toBe("build-abc");
    expect(readFileSync).toHaveBeenCalledTimes(1);
    expect(readFileSync).toHaveBeenCalledWith(
      expect.stringContaining("BUILD_ID"),
      "utf8",
    );
  });

  it("returns null when the build ID file cannot be read", async () => {
    readFileSync.mockImplementation(() => {
      throw new Error("ENOENT");
    });
    const { getBuildId } = await import("./build-info");
    expect(getBuildId()).toBeNull();
    expect(getBuildId()).toBeNull();
    expect(readFileSync).toHaveBeenCalledTimes(1);
  });
});
