import { describe, expect, it } from "vitest";
import { newContractHref, newContractQuery } from "@/lib/contracts/new-contract-url";

describe("newContractUrl", () => {
  it("builds query with optional fields", () => {
    expect(
      newContractQuery({
        name: "Jane",
        email: "j@example.com",
        leadId: "abc",
      }),
    ).toEqual({
      name: "Jane",
      email: "j@example.com",
      leadId: "abc",
    });
  });

  it("builds href", () => {
    expect(newContractHref({ name: "Jane", email: "j@example.com" })).toContain(
      "/admin/contracts/new?",
    );
  });
});