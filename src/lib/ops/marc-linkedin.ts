import { bookingUrl } from "@/lib/booking";
import { getPlatformSession } from "@/lib/growth/repository";
import {
  countLinkedInSyncItems,
  findLinkedInSyncItem,
  getLatestLinkedInReplyDraft,
  listLinkedInSyncItems,
  saveLinkedInReplyDraft,
  updateLinkedInReplyDraft,
  type LinkedInSyncItem,
} from "@/lib/growth/linkedin-inbox-repository";
import { syncLinkedInInboxWithPlaywright } from "@/lib/growth/run-linkedin-inbox-sync";
import { isOpenRouterConfigured, openRouterChat } from "@/lib/growth/openrouter";
import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { requestOperatorApproval } from "@/lib/ops/approvals";
import {
  assessLinkedInThreadFit,
  formatMarcFitBlock,
} from "@/lib/ops/marc-fit";
import type { GrowthSessionCookie } from "@/lib/growth/growth-session-cookie";

function normalizeCookies(cookies: unknown): GrowthSessionCookie[] {
  if (!Array.isArray(cookies)) return [];
  return cookies as GrowthSessionCookie[];
}

export async function formatMarcLinkedInStatus(): Promise<string> {
  const status = await getIntegrationsStatus();
  const session = status.platformSessions.find((row) => row.platform === "linkedin");
  const counts = await countLinkedInSyncItems();
  const latest = await getLatestLinkedInReplyDraft();

  const lines = ["*LinkedIn*"];
  if (!session?.connected) {
    lines.push("Session not connected — use Growth → Connect or /admin/growth/connect?platform=linkedin.");
    return lines.join("\n");
  }
  const who = session.connectedAccountLabel?.trim();
  lines.push(
    `Sign-in: ${session.sessionStatus}${who ? ` (${who})` : ""}.`,
    `Synced inbox: ${counts.messages} message thread(s), ${counts.notifications} notification(s) in Neon.`,
  );
  if (counts.messages + counts.notifications === 0) {
    lines.push(
      "",
      "Nothing synced yet. On your Mac with `npm run dev`, say *sync linkedin inbox* or run `npm run growth:linkedin-inbox`.",
    );
  }
  if (latest) {
    lines.push(
      "",
      `Latest draft (${latest.item.senderLabel ?? latest.item.title}): pending ${latest.status}.`,
      "Say *revise linkedin draft …* or *queue linkedin reply* when you're happy with it.",
    );
  }
  lines.push("", "Harvest comment replies still live in /admin/growth/linkedin.");
  return lines.join("\n").trim();
}

export async function formatMarcLinkedInInbox(): Promise<string> {
  const messages = await listLinkedInSyncItems({ kind: "message", limit: 8 });
  const notifications = await listLinkedInSyncItems({ kind: "notification", limit: 6 });

  if (messages.length === 0 && notifications.length === 0) {
    return "No LinkedIn messages or notifications in the database yet. Sync first (sync linkedin inbox on dev, or npm run growth:linkedin-inbox).";
  }

  const lines = ["*LinkedIn inbox (last sync)*"];
  if (messages.length > 0) {
    lines.push("", "*Messages*");
    for (const row of messages) {
      lines.push(`• ${row.senderLabel ?? row.title} — ${(row.preview ?? "").slice(0, 120)}`);
    }
  }
  if (notifications.length > 0) {
    lines.push("", "*Notifications*");
    for (const row of notifications) {
      lines.push(`• ${row.title ?? "Notification"} — ${(row.preview ?? "").slice(0, 100)}`);
    }
  }
  lines.push("", "Say *draft linkedin reply to [name]* or *reply to [name] on linkedin*.");
  return lines.join("\n").trim();
}

async function composeLinkedInDirectMessage(input: {
  item: LinkedInSyncItem;
  revisionInstruction?: string | null;
  priorDraft?: string | null;
}): Promise<string> {
  const { item } = input;
  const booking = bookingUrl();
  const context = [
    item.itemKind === "message" ? "LinkedIn direct message thread" : "LinkedIn notification",
    `From: ${item.senderLabel ?? item.title ?? "unknown"}`,
    `Snippet: ${item.preview ?? ""}`,
  ].join("\n");

  if (!isOpenRouterConfigured()) {
    return `Hi — thanks for reaching out. Happy to compare notes on what you're building.\n\n${booking}`;
  }

  const system = `You write LinkedIn direct messages for Stackwise Technologies (founders → production-ready systems).

Rules:
- Warm, peer-to-peer, concise (under 120 words unless revision asks otherwise).
- Reference their message specifically.
- One soft CTA with booking link at the end on its own line.
- No hashtags; no "Hope this finds you well".
- OUTPUT: Only the message body to paste into LinkedIn.`;

  const userParts = [context, `Booking link to include once: ${booking}`];
  if (input.priorDraft?.trim()) {
    userParts.push(`Current draft:\n${input.priorDraft}`);
  }
  if (input.revisionInstruction?.trim()) {
    userParts.push(`Operator wants these edits: ${input.revisionInstruction}`);
  } else {
    userParts.push("Write the reply.");
  }

  const result = await openRouterChat(
    [
      { role: "system", content: system },
      { role: "user", content: userParts.join("\n\n") },
    ],
    { maxTokens: 280, temperature: 0.45 },
  );
  if ("error" in result) {
    return `Thanks for the note — open to a short call.\n\n${booking}`;
  }
  return result.text.trim() || `Thanks for the note — open to a short call.\n\n${booking}`;
}

export async function marcSyncLinkedInInbox(): Promise<string> {
  const session = await getPlatformSession("linkedin");
  if (!session?.cookies) {
    return "Connect LinkedIn in Growth settings first, then sync again.";
  }
  try {
    const result = await syncLinkedInInboxWithPlaywright(
      normalizeCookies(session.cookies),
      session.userAgent,
    );
    return `Synced LinkedIn: ${result.messages} message thread(s), ${result.notifications} notification(s). Say linkedin inbox to review.`;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return `LinkedIn sync failed: ${message}`;
  }
}

export async function marcDraftLinkedInReply(
  hint: string,
  revisionInstruction?: string | null,
): Promise<{ text: string; asked: "linkedin_reply" | null }> {
  let item: LinkedInSyncItem | null = null;
  let prior = await getLatestLinkedInReplyDraft();

  if (revisionInstruction?.trim() && prior) {
    item = prior.item;
  } else {
    item = await findLinkedInSyncItem(hint);
    if (!item) {
      return {
        text: `I couldn't match “${hint}” to a synced thread. Run sync linkedin inbox, then linkedin inbox to see names.`,
        asked: null,
      };
    }
    prior = null;
  }

  if (!revisionInstruction?.trim()) {
    const fit = assessLinkedInThreadFit(item);
    if (!fit.ok) {
      return {
        text: [
          `I'm not drafting a reply for this one.`,
          "",
          formatMarcFitBlock(fit),
          "",
          "Pick a message thread from *linkedin inbox* or sync again.",
        ].join("\n"),
        asked: null,
      };
    }
  }

  const body = await composeLinkedInDirectMessage({
    item,
    revisionInstruction,
    priorDraft: prior?.bodyText ?? null,
  });

  let draftId: string;
  if (prior && revisionInstruction) {
    const updated = await updateLinkedInReplyDraft(prior.id, {
      bodyText: body,
      revisionNotes: revisionInstruction,
      status: "pending_review",
    });
    draftId = updated?.id ?? prior.id;
  } else {
    const created = await saveLinkedInReplyDraft({
      itemId: item.id,
      bodyText: body,
      status: "pending_review",
    });
    draftId = created.id;
  }

  const label = item.senderLabel ?? item.title ?? "them";
  const fit = assessLinkedInThreadFit(item);
  return {
    text: [
      `Draft LinkedIn reply to *${label}*:`,
      "",
      formatMarcFitBlock(fit),
      "",
      body,
      "",
      "Tell me what to change (e.g. shorter, mention the diagnostic), or say *queue linkedin reply* to send for approval.",
    ].join("\n"),
    asked: "linkedin_reply",
  };
}

export async function marcQueueLinkedInReplyApproval(): Promise<string> {
  const latest = await getLatestLinkedInReplyDraft();
  if (!latest) {
    return "No LinkedIn draft waiting — say draft linkedin reply to [name] first.";
  }

  const queueFit = assessLinkedInThreadFit(latest.item);
  if (!queueFit.ok) {
    return [
      "I won't queue this — fit isn't strong enough.",
      "",
      formatMarcFitBlock(queueFit),
    ].join("\n");
  }

  if (!latest.bodyText.trim()) {
    return "Draft is empty — revise the LinkedIn reply before queuing for approval.";
  }
  if (!latest.itemId?.trim()) {
    return "LinkedIn thread reference is missing; sync inbox and draft again.";
  }

  const label = latest.item.senderLabel ?? latest.item.title ?? "LinkedIn contact";
  const approval = await requestOperatorApproval({
    kind: "linkedin_reply",
    resourceKey: `linkedin-draft:${latest.id}`,
    title: `LinkedIn reply to ${label}`,
    summary: latest.bodyText.slice(0, 500),
    payload: { draftId: latest.id, itemId: latest.itemId, threadUrl: latest.item.threadUrl },
  });

  await updateLinkedInReplyDraft(latest.id, {
    status: "awaiting_approval",
    approvalId: approval.id,
  });

  return [
    `Queued for your sign-off: LinkedIn reply to ${label}.`,
    `Open /admin/approvals or use the decide link from email/Slack.`,
    "",
    latest.bodyText,
  ].join("\n");
}