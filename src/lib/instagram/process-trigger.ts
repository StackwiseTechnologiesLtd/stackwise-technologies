import { renderInstagramTemplate, triggerMatchesKeyword } from "@/lib/instagram/keyword";
import { isInstagramAccountRateLimited } from "@/lib/instagram/rate-limit";
import type { InstagramCampaign, InstagramCampaignTrigger } from "@/lib/instagram/types";
import { validateInstagramRecipient } from "@/lib/instagram/recipient";
import {
  getAccountIgUserId,
  getDeliveryByTriggerId,
  getSentCampaignDeliveryForRecipient,
  insertDelivery,
  listCampaigns,
} from "@/lib/instagram/repository";

export async function processInstagramKeywordTrigger(input: {
  accountId: string;
  campaignTrigger: InstagramCampaignTrigger;
  mediaId: string | null;
  externalId: string;
  text: string;
  recipientIgsid: string;
  recipientUsername: string | null;
  deliveryTriggerType: string;
  processQueued: (deliveryId: string) => void;
}): Promise<{ handled: boolean; matchedCampaign: boolean }> {
  const accountIgUserId = await getAccountIgUserId(input.accountId);
  const recipientCheck = validateInstagramRecipient({
    deliveryTriggerType: input.deliveryTriggerType,
    triggerExternalId: input.externalId,
    recipientIgsid: input.recipientIgsid,
    accountIgUserId,
  });
  if (!recipientCheck.ok) {
    await insertDelivery({
      campaignId: null,
      accountId: input.accountId,
      status: "skipped",
      skipReason: "invalid_recipient",
      triggerType: input.deliveryTriggerType,
      triggerExternalId: `${input.externalId}:invalid:${recipientCheck.reason}`,
      recipientIgsid: input.recipientIgsid,
      recipientUsername: input.recipientUsername,
      triggerText: input.text,
      errorDetail: recipientCheck.reason,
    });
    return { handled: true, matchedCampaign: false };
  }

  if (await isInstagramAccountRateLimited(input.accountId)) {
    await insertDelivery({
      campaignId: null,
      accountId: input.accountId,
      status: "skipped",
      skipReason: "rate_limited",
      triggerType: input.deliveryTriggerType,
      triggerExternalId: `${input.externalId}:rate:${Date.now()}`,
      recipientIgsid: input.recipientIgsid,
      recipientUsername: input.recipientUsername,
      triggerText: input.text,
    });
    return { handled: true, matchedCampaign: false };
  }

  const campaignsForAccount = await listCampaigns(input.accountId);
  const eligible = campaignsForAccount.filter((c) => c.triggerType === input.campaignTrigger);

  const scoped = input.mediaId
    ? eligible.filter((c) => c.mediaId === input.mediaId)
    : eligible.filter((c) => !c.mediaId);

  const keywordMatch = scoped.find((c) =>
    triggerMatchesKeyword(input.campaignTrigger, input.text, c.keyword),
  );

  if (keywordMatch && !keywordMatch.active) {
    await insertDelivery({
      campaignId: keywordMatch.id,
      accountId: input.accountId,
      status: "skipped",
      skipReason: "campaign_inactive",
      triggerExternalId: input.externalId,
      recipientIgsid: input.recipientIgsid,
      recipientUsername: input.recipientUsername,
      triggerText: input.text,
      triggerType: input.deliveryTriggerType,
    });
    return { handled: true, matchedCampaign: true };
  }

  if (scoped.length > 0 && !keywordMatch) {
    return { handled: false, matchedCampaign: false };
  }

  if (!keywordMatch?.active) {
    return { handled: false, matchedCampaign: false };
  }

  if (await getDeliveryByTriggerId(input.externalId)) {
    await insertDelivery({
      campaignId: keywordMatch.id,
      accountId: input.accountId,
      status: "skipped",
      skipReason: "duplicate",
      triggerExternalId: `${input.externalId}:dup:${crypto.randomUUID().slice(0, 8)}`,
      recipientIgsid: input.recipientIgsid,
      recipientUsername: input.recipientUsername,
      triggerText: input.text,
      triggerType: input.deliveryTriggerType,
    });
    return { handled: true, matchedCampaign: true };
  }

  const igsid = input.recipientIgsid?.trim() ?? "";
  if (
    igsid &&
    (await getSentCampaignDeliveryForRecipient({
      campaignId: keywordMatch.id,
      recipientIgsid: igsid,
    }))
  ) {
    await insertDelivery({
      campaignId: keywordMatch.id,
      accountId: input.accountId,
      status: "skipped",
      skipReason: "duplicate_recipient",
      triggerExternalId: `${input.externalId}:dup_recipient:${crypto.randomUUID().slice(0, 8)}`,
      recipientIgsid: input.recipientIgsid,
      recipientUsername: input.recipientUsername,
      triggerText: input.text,
      triggerType: input.deliveryTriggerType,
    });
    return { handled: true, matchedCampaign: true };
  }

  const preview = buildPreviewMessage(keywordMatch, input.recipientUsername);

  const deliveryId = await insertDelivery({
    campaignId: keywordMatch.id,
    accountId: input.accountId,
    status: "queued",
    triggerExternalId: input.externalId,
    recipientIgsid: input.recipientIgsid,
    recipientUsername: input.recipientUsername,
    triggerText: input.text,
    privateReplyPreview: preview,
    triggerType: input.deliveryTriggerType,
  });
  input.processQueued(deliveryId);
  return { handled: true, matchedCampaign: true };
}

function buildPreviewMessage(
  campaign: InstagramCampaign,
  username: string | null,
): string {
  return renderInstagramTemplate(campaign.privateReplyTemplate, { username });
}