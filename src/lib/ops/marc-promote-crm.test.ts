import { describe, expect, it } from "vitest";
import { parsePromoteRequest, promoteHintFromText } from "@/lib/ops/marc-promote-crm";

describe("parsePromoteRequest", () => {
  it("parses batch count and draft follow-up", () => {
    expect(parsePromoteRequest("promote top 3 to CRM")).toEqual({
      hint: "top",
      count: 3,
      draftOutreach: false,
    });
    expect(parsePromoteRequest("Promote Acme Corp to CRM and draft outreach")).toEqual({
      hint: "Acme Corp",
      count: 1,
      draftOutreach: true,
    });
  });

  it("caps batch size at five", () => {
    expect(parsePromoteRequest("promote top 12 to crm").count).toBe(5);
  });
});

describe("promoteHintFromText", () => {
  it("does not treat top N as a company name", () => {
    expect(promoteHintFromText("promote top 3 to CRM")).toBe("top");
  });
});