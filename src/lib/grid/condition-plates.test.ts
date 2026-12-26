import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { CONDITION_LABELS } from "../home-assistant";
import { conditionPlate } from "./condition-plates";

describe("conditionPlate", () => {
  it("resolves every known condition to a plate that exists", () => {
    for (const condition of Object.keys(CONDITION_LABELS)) {
      const file = path.join(process.cwd(), "public", conditionPlate(condition));
      expect(existsSync(file), `${condition} -> ${file}`).toBe(true);
    }
  });

  it("rests on the sleepy frog for an unknown condition", () => {
    expect(conditionPlate("unavailable")).toContain("icon-sleepy-frog");
  });
});
