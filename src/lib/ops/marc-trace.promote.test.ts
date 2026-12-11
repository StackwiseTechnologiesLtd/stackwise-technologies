import { describe, expect, it } from "vitest";
import { toolStepsForIntent } from "@/lib/ops/marc-trace";

describe("toolStepsForIntent promote_crm", () => {
  it("single promote", () => {
    const steps = toolStepsForIntent({
      type: "promote_crm",
      hint: "top",
      count: 1,
      draftOutreach: false,
    });
    expect(steps).toHaveLength(1);
    expect(steps[0]?.label).toBe("Promoted to CRM");
  });

  it("batch promote with draft", () => {
    const steps = toolStepsForIntent({
      type: "promote_crm",
      hint: "top",
      count: 3,
      draftOutreach: true,
    });
    expect(steps.map((step) => step.label)).toEqual([
      "Promoted to CRM",
      "Drafted outreach for approval",
    ]);
  });
});