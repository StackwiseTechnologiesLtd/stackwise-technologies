import { describe, expect, it } from "vitest";
import { maskInviteEmail } from "@/lib/agency/mask-invite-email";

describe("maskInviteEmail", () => {
  it("masks local part", () => {
    expect(maskInviteEmail("client@acme.example")).toBe("c***@acme.example");
  });
});