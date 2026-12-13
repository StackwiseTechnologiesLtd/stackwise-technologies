import { describe, expect, it } from "vitest";
import { isFollowUpSendPhrase } from "@/lib/ops/marc-follow-up-intent";

describe("isFollowUpSendPhrase", () => {
  it("matches natural send phrases", () => {
    expect(isFollowUpSendPhrase("let's send the follow ups")).toBe(true);
    expect(isFollowUpSendPhrase("lets send the follow-ups")).toBe(true);
    expect(isFollowUpSendPhrase("send the follow-ups")).toBe(true);
  });

  it("does not match list-only", () => {
    expect(isFollowUpSendPhrase("what follow-ups are due")).toBe(false);
  });
});