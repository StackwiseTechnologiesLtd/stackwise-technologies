import { describe, expect, it } from "vitest";
import { barColumnWidth, clampIndex, valueScale } from "@/components/swds/chart-layout";
import { mix, seededSeries } from "@/components/swds/chart-kit";

describe("swds chart-kit", () => {
  it("mixes hex toward a target color", () => {
    expect(mix("#000000", 1)).toBe("#ffffff");
    expect(mix("#000000", 0)).toBe("#000000");
  });

  it("seededSeries is stable for the same seed", () => {
    const a = seededSeries(42, 12, 100, 2, 20);
    const b = seededSeries(42, 12, 100, 2, 20);
    expect(a).toEqual(b);
    expect(a).toHaveLength(12);
  });
});

describe("swds chart-layout", () => {
  it("barColumnWidth handles single column", () => {
    expect(barColumnWidth(400, 1, 8)).toBe(400);
  });

  it("clampIndex bounds to array length", () => {
    expect(clampIndex(99, 7)).toBe(6);
    expect(clampIndex(-1, 7)).toBe(0);
  });

  it("valueScale avoids NaN when max equals min", () => {
    expect(valueScale(5, 5, 5, 100)).toBe(50);
  });
});