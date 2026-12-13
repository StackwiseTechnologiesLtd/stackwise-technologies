import { describe, expect, it } from "vitest";
import { ilikePattern, normalizeAgencySearchQuery } from "@/lib/admin/agency-search";

describe("agency-search", () => {
  it("normalizes query length", () => {
    expect(normalizeAgencySearchQuery("a")).toBeNull();
    expect(normalizeAgencySearchQuery("  Acme  Corp ")).toBe("Acme Corp");
  });

  it("escapes ilike metacharacters", () => {
    expect(ilikePattern("100%")).toBe("%100\\%%");
    expect(ilikePattern("a_b")).toBe("%a\\_b%");
  });
});