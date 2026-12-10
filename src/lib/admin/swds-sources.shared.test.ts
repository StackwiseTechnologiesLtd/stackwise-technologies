import { describe, expect, it } from "vitest";
import { bundleSwdsPasteSource, formatSwdsPasteSource } from "./swds-sources.shared";

describe("swds paste sources", () => {
  it("rewrites relative imports to @/components/swds", () => {
    const out = formatSwdsPasteSource('import { x } from "./chart-kit";');
    expect(out).toContain('from "@/components/swds/chart-kit"');
  });

  it("bundles transitive local imports dependencies-first", () => {
    const sources = {
      leaf: `import { a } from "./core";\nexport const L = 1;`,
      core: `export const a = 1;`,
      "kpi-card": `import { L } from "./leaf";\nexport function KpiCard() {}`,
    };
    const bundled = bundleSwdsPasteSource("kpi-card", sources);
    const coreIdx = bundled.indexOf("// --- core ---");
    const leafIdx = bundled.indexOf("// --- leaf ---");
    const kpiIdx = bundled.indexOf("// --- kpi-card ---");
    expect(coreIdx).toBeGreaterThanOrEqual(0);
    expect(leafIdx).toBeGreaterThan(coreIdx);
    expect(kpiIdx).toBeGreaterThan(leafIdx);
  });
});