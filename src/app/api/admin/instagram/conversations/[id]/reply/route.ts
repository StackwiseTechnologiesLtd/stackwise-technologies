import { NextResponse } from "next/server";
import {
  isInstagramApiError,
  requireAccountScope,
  requireInstagramApiAccess,
} from "@/lib/instagram/api-auth";
import {
  isInstagramDryRun,
  sendInstagramDirectMessage,
} from "@/lib/instagram/graph-send";
import {
  getInstagramConversation,
  hasRecentDuplicateOutboundMessage,
  recordOutboundInstagramMessage,
} from "@/lib/instagram/inbox-repository";
import {
  validateInstagramOutboundMessage,
  validateInstagramRecipient,
} from "@/lib/instagram/recipient";
import {
  getAccountAccessToken,
  getAccountIgUserId,
} from "@/lib/instagram/repository";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await requireInstagramApiAccess();
  if (isInstagramApiError(ctx)) return ctx;
  const { id } = await context.params;
  const body = (await request.json()) as { message?: string };
  const message = body.message?.trim() ?? "";
  const messageCheck = validateInstagramOutboundMessage(message);
  if (!messageCheck.ok) {
    return NextResponse.json({ error: messageCheck.reason }, { status: 400 });
  }

  try {
    const conversation = await getInstagramConversation(id);
    if (!conversation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const denied = requireAccountScope(ctx.access, conversation.accountId);
    if (denied) return denied;

    const igAccountId = await getAccountIgUserId(conversation.accountId);
    const recipientCheck = validateInstagramRecipient({
      deliveryTriggerType: "dm",
      triggerExternalId: `manual:${id}:${Date.now()}`,
      recipientIgsid: conversation.participantIgsid,
      accountIgUserId: igAccountId,
    });
    if (!recipientCheck.ok) {
      return NextResponse.json({ error: recipientCheck.reason }, { status: 400 });
    }

    if (await hasRecentDuplicateOutboundMessage({ conversationId: id, bodyText: message })) {
      return NextResponse.json(
        { error: "duplicate_send", hint: "This message was already sent to this thread recently." },
        { status: 409 },
      );
    }

    if (isInstagramDryRun()) {
      await recordOutboundInstagramMessage({
        accountId: conversation.accountId,
        participantIgsid: conversation.participantIgsid,
        participantUsername: conversation.participantUsername,
        bodyText: message,
        externalMessageId: "dry_run",
        sendStatus: "sent",
      });
      return NextResponse.json({ ok: true, messageId: "dry_run", dryRun: true });
    }

    const token = await getAccountAccessToken(conversation.accountId);
    if (!token) {
      return NextResponse.json({ error: "No access token on account" }, { status: 400 });
    }
    if (!igAccountId) {
      return NextResponse.json({ error: "Instagram account id missing" }, { status: 400 });
    }

    const result = await sendInstagramDirectMessage({
      igAccountId,
      recipientIgsid: conversation.participantIgsid,
      message,
      accessToken: token,
    });

    if (!result.ok) {
      await recordOutboundInstagramMessage({
        accountId: conversation.accountId,
        participantIgsid: conversation.participantIgsid,
        participantUsername: conversation.participantUsername,
        bodyText: message,
        externalMessageId: null,
        sendStatus: "failed",
        errorDetail: result.error,
      });
      return NextResponse.json(
        {
          error: result.error,
          hint: "Instagram only allows replies within the messaging window (typically 24 hours after the user's last message).",
        },
        { status: 422 },
      );
    }

    await recordOutboundInstagramMessage({
      accountId: conversation.accountId,
      participantIgsid: conversation.participantIgsid,
      participantUsername: conversation.participantUsername,
      bodyText: message,
      externalMessageId: result.messageId,
      sendStatus: "sent",
    });

    return NextResponse.json({ ok: true, messageId: result.messageId });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Send failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}