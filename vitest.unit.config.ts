import { defineConfig } from "vitest/config";

// Unit tests for pure library code (grid solver, theme resolver, ...).
// Storybook browser tests live in vitest.config.ts and are not part of
// this run.
export default defineConfig({
  test: {
    name: "unit",
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
