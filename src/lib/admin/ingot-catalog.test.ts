import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INGOT_COMPONENT_ENTRIES } from "./ingot-component-catalog";

const INGOT_DIR = path.join(process.cwd(), "src/components/ingot");

describe("ingot component catalog", () => {
  it("maps gallery entries to files under src/components/ingot", () => {
    for (const entry of INGOT_COMPONENT_ENTRIES) {
      const tsx = path.join(INGOT_DIR, `${entry.slug}.tsx`);
      expect(fs.existsSync(tsx), `missing ${entry.slug}.tsx`).toBe(true);
    }
  });
});