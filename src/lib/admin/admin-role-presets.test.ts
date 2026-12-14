import { describe, expect, it } from "vitest";
import { scopesForAdminRole } from "@/lib/admin/admin-role-presets";

describe("admin role presets", () => {
  it("maps finance role to revenue scopes", () => {
    const scopes = scopesForAdminRole("finance");
    expect(scopes).toContain("revenue.payment_links");
    expect(scopes).not.toContain("pipeline.crm");
  });

  it("maps instagram_operator to instagram scope only", () => {
    expect(scopesForAdminRole("instagram_operator")).toEqual(["pipeline.instagram"]);
  });
});