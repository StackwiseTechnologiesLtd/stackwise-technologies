import { describe, expect, it } from "vitest";
import { BRAND_COMPONENT_ENTRIES } from "./brand-components-catalog";
import { BRAND_COMPONENT_REACT_CODE, getBrandComponentReactCode } from "./brand-components-code";

describe("brand-components-code", () => {
  it("provides React snippets for every catalog entry", () => {
    for (const entry of BRAND_COMPONENT_ENTRIES) {
      const code = getBrandComponentReactCode(entry.id);
      expect(code.length).toBeGreaterThan(20);
      expect(code).not.toContain("not published yet");
    }
  });

  it("maps known ids in the code registry", () => {
    expect(Object.keys(BRAND_COMPONENT_REACT_CODE).length).toBeGreaterThanOrEqual(
      BRAND_COMPONENT_ENTRIES.length,
    );
  });
});