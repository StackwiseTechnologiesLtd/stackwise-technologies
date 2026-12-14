import { describe, expect, it } from "vitest";
import {
  validateInstagramOutboundMessage,
  validateInstagramRecipient,
} from "@/lib/instagram/recipient";

describe("validateInstagramRecipient", () => {
  it("rejects DM without igsid", () => {
    expect(
      validateInstagramRecipient({
        deliveryTriggerType: "dm",
        triggerExternalId: "m1",
        recipientIgsid: "",
      }),
    ).toEqual({ ok: false, reason: "missing_igsid" });
  });

  it("rejects comment without author id", () => {
    expect(
      validateInstagramRecipient({
        deliveryTriggerType: "comment",
        triggerExternalId: "c1",
        recipientIgsid: null,
      }),
    ).toEqual({ ok: false, reason: "missing_comment_author_id" });
  });

  it("rejects account messaging itself", () => {
    expect(
      validateInstagramRecipient({
        deliveryTriggerType: "dm",
        triggerExternalId: "m1",
        recipientIgsid: "17841400000000000",
        accountIgUserId: "17841400000000000",
      }),
    ).toEqual({ ok: false, reason: "recipient_is_account" });
  });
});

describe("validateInstagramOutboundMessage", () => {
  it("rejects empty body", () => {
    expect(validateInstagramOutboundMessage("   ")).toEqual({
      ok: false,
      reason: "empty_message",
    });
  });
});