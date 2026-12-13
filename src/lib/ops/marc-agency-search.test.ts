import { describe, expect, it } from "vitest";
import { parseAgencySearchQuery } from "@/lib/ops/marc-agency-search";

describe("parseAgencySearchQuery", () => {
  it("extracts query from natural phrases", () => {
    expect(parseAgencySearchQuery("search agency for Acme Ltd")).toBe("Acme Ltd");
    expect(parseAgencySearchQuery("look up Teddy in CRM")).toBe("Teddy");
    expect(parseAgencySearchQuery("find invoice 1042 in admin")).toBe("invoice 1042");
  });

  it("returns null for short or unrelated text", () => {
    expect(parseAgencySearchQuery("find new leads")).toBeNull();
    expect(parseAgencySearchQuery("search agency for x")).toBeNull();
  });
});