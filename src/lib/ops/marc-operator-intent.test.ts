import { describe, expect, it } from "vitest";
import {
  isOutreachFunnelPhrase,
  parseOperatorContextPatch,
  wantsOperatorContextStatus,
} from "@/lib/ops/marc-operator-intent";

describe("marc-operator-intent", () => {
  it("parses save focus", () => {
    expect(parseOperatorContextPatch("save focus to diagnostics this month")).toEqual({
      focus: "diagnostics this month",
    });
  });

  it("detects outreach funnel phrases", () => {
    expect(isOutreachFunnelPhrase("outreach stats")).toBe(true);
    expect(isOutreachFunnelPhrase("pipeline funnel report")).toBe(false);
  });

  it("detects show focus", () => {
    expect(wantsOperatorContextStatus("what is my marc focus")).toBe(true);
  });
});