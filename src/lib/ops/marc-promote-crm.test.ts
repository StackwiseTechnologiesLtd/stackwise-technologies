import { describe, expect, it } from "vitest";
import { promoteHintFromText } from "./marc-promote-crm";

describe("promoteHintFromText", () => {
  it("parses top and named promotes", () => {
    expect(promoteHintFromText("promote the top fit to CRM")).toBe("top");
    expect(promoteHintFromText("promote Hussain Web Solutions to CRM")).toBe(
      "Hussain Web Solutions",
    );
    expect(promoteHintFromText("promote Acme to the pipeline")).toBe("Acme");
  });
});