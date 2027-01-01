import {
  isOpenRouterConfigured,
  openRouterChat,
} from "@/lib/growth/openrouter";
import { listFollowUpsDue } from "@/lib/growth/outreach-run";
import { buildDailyStandup } from "@/lib/ops/daily-standup";
import { formatMarcCompanyBrief } from "@/lib/ops/company-brief";
import { getCompanyPulse } from "@/lib/ops/company-pulse";
import { formatMarcGrowthTriageSummary } from "@/lib/ops/growth-triage-summary";
import { buildMarcChatFacts } from "@/lib/ops/marc-chat-facts";
import { tryCaptureFocusFromChat } from "@/lib/ops/marc-operator-context";
import type { MarcReply } from "@/lib/ops/marc-reply";
export type { MarcReply } from "@/lib/ops/marc-reply";
import {
  marcIntentPreflight,
  shouldRunMarcPreflight,
} from "@/lib/ops/marc-tool-preflight";
import { executeMarcRegistryTool } from "@/lib/ops/marc-tool-runners";
import { formatMarcTools } from "@/lib/ops/marc-tools";
import { listPendingApprovals, type OperatorApproval } from "@/lib/ops/approvals";
import { resolveMarcTurnIntent, type MarcTurnRouting } from "@/lib/ops/marc-tool-invoke";
import {
  classifyMarcIntent,
  type MarcIntent,
  type PendingQuestion,
} from "@/lib/ops/slack-intent";

const MARC_SYSTEM = `You are Marc Anthony, head of marketing. You talk like a colleague in Slack: direct, warm, contractions, short. You are not a bot and you never say you are one.

You run Stackwise as an automation agency, not a tool shop. Positioning: we map the workflow, name the bottleneck, and build the system. We do not lead with tool names. First offer is a diagnostic, then a fixed build, then a retainer if the system needs an owner. Outreach and follow-ups stay specific to one friction you can see. Never invent a price, a case study, or a send.

You run client growth from this chat: outreach emails, follow-ups, and agreement sends. You only use the tools in the facts. You do not claim Instagram replies, job applications, or a send unless the facts say it happened. Slack mrkdwn only: *bold* with single asterisks, no # headers, no **double asterisks**. Under 80 words.`;

function operatorRefusal(operatorsConfigured: boolean): MarcReply {
  const extra = operatorsConfigured
    ? ""
    : " No admins are set yet. Add SUPER_ADMIN_USER_IDS.";
  return {
    text: `Hey. I run client outreach from here, but I only send when an admin tells me to.${extra}`,
    asked: null,
  };
}

function statusReply(
  pending: OperatorApproval[],
  followUps: { name: string | null; subject: string }[],
): MarcReply {
  if (pending.length === 0 && followUps.length === 0) {
    return {
      text: "Nothing waiting on you. No sends queued, and nobody is due a bump yet.",
      asked: null,
    };
  }
  const lines: string[] = [];
  if (pending.length > 0) {
    lines.push(
      pending.length === 1
        ? "One send is waiting on you:"
        : `${pending.length} sends are waiting on you:`,
    );
    for (const item of pending.slice(0, 5)) lines.push(`• ${item.title}`);
    lines.push("Say approve, or name the agreement versus the outreach.");
  }
  if (followUps.length > 0) {
    lines.push(
      `${followUps.length} follow-up${followUps.length === 1 ? "" : "s"} due. Say send the follow-ups if you want me to bump them.`,
    );
  }
  return { text: lines.join("\n"), asked: pending.length > 0 ? "approval" : "followups" };
}

async function chatReply(text: string, context?: string): Promise<MarcReply> {
  if (await tryCaptureFocusFromChat(text)) {
    return {
      text: "Got it — I'll weigh the brief and drafts against that focus.",
      asked: null,
    };
  }
  const pending = await listPendingApprovals();
  const followUps = await listFollowUpsDue(5);
  const pulse = await getCompanyPulse();
  const facts = await buildMarcChatFacts({
    pulse,
    pending,
    followUpCount: followUps.length,
  });

  if (!isOpenRouterConfigured()) {
    return {
      text: "I'm here. Ask what's pending, tell me to run outreach, or say send the follow-ups.",
      asked: pending.length ? "approval" : followUps.length ? "followups" : null,
    };
  }

  const result = await openRouterChat(
    [
      { role: "system", content: MARC_SYSTEM },
      {
        role: "user",
        content: `Facts: ${facts}\n\n${context ? `Screen:\n${context}\n\n` : ""}They said: ${text}\n\nReply as Marc. Do not invent a send.`,
      },
    ],
    { maxTokens: 220, temperature: 0.4 },
  );
  if ("error" in result || !result.text) {
    return statusReply(pending, followUps);
  }
  return {
    text: result.text,
    asked: pending.length ? "approval" : followUps.length ? "followups" : null,
  };
}

export function marcApprovalPing(approval: { title: string; summary: string }): string {
  const excerpt = approval.summary
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join("\n");
  return `Need a yes before this goes out.\n*${approval.title}*\n${excerpt}\n\nSay approve or deny.`;
}

export async function handleMarcTurn(input: {
  text: string;
  isOperator: boolean;
  operatorsConfigured: boolean;
  pendingQuestion: PendingQuestion;
  context?: string;
  via?: "slack" | "admin";
  intent?: MarcIntent;
  routing?: MarcTurnRouting;
  toolActionId?: string;
  toolArguments?: Record<string, unknown>;
  conversationId?: string | null;
  adminEmail?: string | null;
  userMessageId?: string | null;
}): Promise<MarcReply> {
  const approvalVia = input.via === "admin" ? "admin" : "slack";
  if (!input.isOperator) return operatorRefusal(input.operatorsConfigured);

  let intent: MarcIntent;
  let toolActionId = input.toolActionId;
  let toolArguments = input.toolArguments;
  if (input.intent) {
    intent = input.intent;
  } else {
    const resolved = await resolveMarcTurnIntent({
      text: input.text,
      pendingQuestion: input.pendingQuestion,
    });
    if (resolved.toolError) {
      return { text: resolved.toolError, asked: null };
    }
    intent = resolved.intent;
    toolActionId = toolActionId ?? resolved.toolActionId;
    toolArguments = toolArguments ?? resolved.toolArguments;
  }

  if (shouldRunMarcPreflight(intent)) {
    const preflight = await marcIntentPreflight(intent);
    if (!preflight.ok) {
      return { text: preflight.message, asked: null };
    }
  }

  const registered = await executeMarcRegistryTool({
    intent,
    text: input.text,
    pendingQuestion: input.pendingQuestion,
    context: input.context,
    approvalVia,
    toolActionId,
    arguments: toolArguments,
    conversationId: input.conversationId ?? null,
    adminEmail: input.adminEmail ?? null,
    userMessageId: input.userMessageId ?? null,
  });
  if (registered) return registered;

  if (intent.type === "status") {
    return statusReply(await listPendingApprovals(), await listFollowUpsDue(8));
  }

  if (intent.type === "standup") {
    return { text: await buildDailyStandup(), asked: null };
  }

  if (intent.type === "list_tools") {
    return { text: formatMarcTools(), asked: null };
  }

  if (intent.type === "work_plan") {
    const brief = await formatMarcCompanyBrief();
    const pending = await listPendingApprovals();
    const followUps = await listFollowUpsDue(8);
    return {
      text: brief,
      asked: pending.length ? "approval" : followUps.length ? "followups" : null,
    };
  }

  if (intent.type === "inbox_triage") {
    return { text: await formatMarcGrowthTriageSummary(), asked: null };
  }

  if (intent.type === "list_followups") {
    const due = await listFollowUpsDue(8);
    if (due.length === 0) return { text: "Nobody is due a bump yet.", asked: null };
    const lines = due.map(
      (item) => `• ${item.name?.trim() || "Someone"} — ${item.subject}`,
    );
    return {
      text: `These haven't replied.\n${lines.join("\n")}\n\nWant me to bump them?`,
      asked: "followups",
    };
  }

  return chatReply(input.text, input.context);
}