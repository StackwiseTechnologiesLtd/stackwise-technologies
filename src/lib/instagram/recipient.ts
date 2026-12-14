import type { OutboundGuardResult } from "@/lib/outbound/message-guards";

const IGSID_PATTERN = /^\d{5,32}$/;

export function validateInstagramRecipient(input: {
  deliveryTriggerType: string;
  triggerExternalId: string;
  recipientIgsid: string | null | undefined;
  accountIgUserId?: string | null;
}): OutboundGuardResult {
  const triggerId = input.triggerExternalId?.trim() ?? "";
  if (!triggerId) {
    return { ok: false, reason: "missing_trigger_id" };
  }

  const igsid = input.recipientIgsid?.trim() ?? "";
  const type = input.deliveryTriggerType;

  if (type === "dm" || type === "story_reply") {
    if (!igsid) return { ok: false, reason: "missing_igsid" };
  } else if (type === "comment" && !igsid) {
    return { ok: false, reason: "missing_comment_author_id" };
  }

  if (igsid) {
    if (!IGSID_PATTERN.test(igsid)) {
      return { ok: false, reason: "invalid_igsid_format" };
    }
    if (input.accountIgUserId && igsid === input.accountIgUserId) {
      return { ok: false, reason: "recipient_is_account" };
    }
  }

  return { ok: true };
}

export function validateInstagramOutboundMessage(message: string): OutboundGuardResult {
  const text = message.trim();
  if (!text) return { ok: false, reason: "empty_message" };
  if (text.length > 1000) return { ok: false, reason: "message_too_long" };
  return { ok: true };
}