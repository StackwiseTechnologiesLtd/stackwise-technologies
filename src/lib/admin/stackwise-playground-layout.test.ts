import { describe, expect, it } from "vitest";
import { STACKWISE_COMPONENT_ENTRIES } from "./stackwise-component-catalog";
import { stackwisePlaygroundLayout } from "./stackwise-playground-layout";

describe("stackwise playground layout", () => {
  it("defines layout for every catalog slug", () => {
    for (const entry of STACKWISE_COMPONENT_ENTRIES) {
      const layout = stackwisePlaygroundLayout(entry.slug);
      expect(layout.dialogMaxWidth, entry.slug).toBeTruthy();
      expect(layout.bodyClass, entry.slug).toBeTruthy();
    }
  });

  it("uses a compact dialog for pagination", () => {
    const layout = stackwisePlaygroundLayout("admin-panel-pagination");
    expect(layout.dialogMaxWidth).toContain("max-w-md");
    expect(layout.bodyClass).not.toContain("min-h-");
  });
});