import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SWDS_COMPONENT_ENTRIES } from "./swds-catalog";

const SWDS_DIR = path.join(process.cwd(), "src/components/swds");

describe("swds catalog", () => {
  it("maps gallery entries to files under src/components/swds", () => {
    for (const entry of SWDS_COMPONENT_ENTRIES) {
      const tsx = path.join(SWDS_DIR, `${entry.slug}.tsx`);
      expect(fs.existsSync(tsx), `missing ${entry.slug}.tsx`).toBe(true);
    }
  });
});