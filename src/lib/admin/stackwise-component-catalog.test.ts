import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { stackwiseSourcePath } from "./stackwise-component-sources.server";
import { STACKWISE_COMPONENT_ENTRIES } from "./stackwise-component-catalog";

describe("stackwise component catalog", () => {
  it("maps gallery entries to source files on disk", () => {
    for (const entry of STACKWISE_COMPONENT_ENTRIES) {
      const rel = stackwiseSourcePath(entry.slug);
      expect(rel, `missing path map for ${entry.slug}`).toBeTruthy();
      const absolute = path.join(process.cwd(), rel!);
      expect(fs.existsSync(absolute), `missing ${rel}`).toBe(true);
    }
  });
});