import {
  isInstagramDryRun,
  sendInstagramDirectMessage,
  sendInstagramPrivateReply,
  sendInstagramPublicCommentReply,
} from "@/lib/instagram/graph-send";
import { recordOutboundInstagramMessage } from "@/lib/instagram/inbox-repository";
import { renderInstagramTemplate } from "@/lib/instagram/keyword";
import { appendTrackedButtonsToMessage } from "@/lib/instagram/tracked-links";
import { bridgeInstagramDeliveryToGrowth } from "@/lib/instagram/growth-bridge";
import {
  validateInstagramOutboundMessage,
  validateInstagramRecipient,
} from "@/lib/instagram/recipient";
import {
  getAccountAccessToken,
  getAccountIgUserId,
  getDeliveryWithCampaign,
  getSentCampaignDeliveryForRecipient,
  updateDeliveryStatus,
} from "@/lib/instagram/repository";

export async function processInstagramDelivery(deliveryId: string): Promise<void> {
  const loaded = await getDeliveryWithCampaign(deliveryId);
  if (!loaded) return;

  const { delivery, campaign } = loaded;

  if (delivery.status !== "queued") {
    return;
  }

  if (!campaign) {
    await updateDeliveryStatus(deliveryId, {
      status: "skipped",
      skipReason: "campaign_missing",
    });
    return;
  }

  if (!campaign.active) {
    await updateDeliveryStatus(deliveryId, {
      status: "skipped",
      skipReason: "campaign_inactive",
    });
    return;
  }

  const accountIgUserId = await getAccountIgUserId(delivery.accountId);
  const recipientCheck = validateInstagramRecipient({
    deliveryTriggerType: delivery.triggerType,
    triggerExternalId: delivery.triggerExternalId,
    recipientIgsid: delivery.recipientIgsid,
    accountIgUserId,
  });
  if (!recipientCheck.ok) {
    await updateDeliveryStatus(deliveryId, {
      status: "skipped",
      skipReason: "invalid_recipient",
      errorDetail: recipientCheck.reason,
    });
    return;
  }

  const recipientIgsid = delivery.recipientIgsid?.trim() ?? "";
  if (recipientIgsid) {
    const prior = await getSentCampaignDeliveryForRecipient({
      campaignId: campaign.id,
      recipientIgsid,
      excludeDeliveryId: deliveryId,
    });
    if (prior) {
      await updateDeliveryStatus(deliveryId, {
        status: "skipped",
        skipReason: "duplicate_recipient",
      });
      return;
    }
  }

  let message =
    delivery.privateReplyPreview ??
    renderInstagramTemplate(campaign.privateReplyTemplate, {
      username: delivery.recipientUsername,
    });

  message = await appendTrackedButtonsToMessage({
    message,
    campaign,
    deliveryId,
  });

  const messageCheck = validateInstagramOutboundMessage(message);
  if (!messageCheck.ok) {
    await updateDeliveryStatus(deliveryId, {
      status: "skipped",
      skipReason: "invalid_message",
      errorDetail: messageCheck.reason,
    });
    return;
  }

  async function logOutbound(send: {
    externalMessageId: string | null;
    sendStatus: string;
    errorDetail?: string | null;
  }) {
    if (!delivery.recipientIgsid) return;
    await recordOutboundInstagramMessage({
      accountId: delivery.accountId,
      participantIgsid: delivery.recipientIgsid,
      participantUsername: delivery.recipientUsername,
      bodyText: message,
      externalMessageId: send.externalMessageId,
      deliveryId,
      sendStatus: send.sendStatus,
      errorDetail: send.errorDetail ?? null,
    });
  }

  if (isInstagramDryRun()) {
    await updateDeliveryStatus(deliveryId, {
      status: "skipped",
      skipReason: "dry_run",
      metaMessageId: "dry_run",
    });
    await logOutbound({
      externalMessageId: "dry_run",
      sendStatus: "skipped",
      errorDetail: "INSTAGRAM_DRY_RUN=1 — message not sent to Meta",
    });
    return;
  }

  const token = await getAccountAccessToken(delivery.accountId);
  if (!token) {
    await updateDeliveryStatus(deliveryId, {
      status: "failed",
      errorDetail: "No access token on account",
    });
    return;
  }

  const isComment = delivery.triggerType === "comment";
  const result = isComment
    ? await sendInstagramPrivateReply({
        commentId: delivery.triggerExternalId,
        message,
        accessToken: token,
      })
    : await (async () => {
        const igAccountId = await getAccountIgUserId(delivery.accountId);
        if (!igAccountId || !delivery.recipientIgsid) {
          return { ok: false as const, error: "Missing IG account or recipient for DM send" };
        }
        return sendInstagramDirectMessage({
          igAccountId,
          recipientIgsid: delivery.recipientIgsid,
          message,
          accessToken: token,
        });
      })();

  if (!result.ok) {
    await updateDeliveryStatus(deliveryId, {
      status: "failed",
      errorDetail: result.error,
    });
    await logOutbound({
      externalMessageId: null,
      sendStatus: "failed",
      errorDetail: result.error,
    });
    return;
  }

  await updateDeliveryStatus(deliveryId, {
    status: "sent",
    metaMessageId: result.messageId,
    sentAt: new Date().toISOString(),
  });
  await logOutbound({ externalMessageId: result.messageId, sendStatus: "sent" });

  try {
    await bridgeInstagramDeliveryToGrowth({
      deliveryId,
      campaignName: campaign.name,
      recipientUsername: delivery.recipientUsername,
      recipientIgsid: delivery.recipientIgsid,
      accountId: delivery.accountId,
      triggerType: delivery.triggerType,
      mediaId: campaign.mediaId,
    });
  } catch (error) {
    console.error("[instagram] growth bridge failed", deliveryId, error);
  }

  if (isComment && campaign.publicReplyTemplate?.trim()) {
    const publicText = renderInstagramTemplate(campaign.publicReplyTemplate, {
      username: delivery.recipientUsername,
    });
    const pub = await sendInstagramPublicCommentReply({
      commentId: delivery.triggerExternalId,
      message: publicText,
      accessToken: token,
    });
    if (!pub.ok) {
      await updateDeliveryStatus(deliveryId, {
        status: "sent",
        errorDetail: `Private reply ok; public reply failed: ${pub.error}`,
      });
    }
  }
}