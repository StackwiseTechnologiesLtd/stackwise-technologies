import {
  isOpenRouterConfigured,
  openRouterChat,
} from "@/lib/growth/openrouter";
import {
  listFollowUpsDue,
  queueDueFollowUps,
  runOutreachCampaign,
} from "@/lib/growth/outreach-run";
import { discoverFirecrawlBatch } from "@/lib/growth/reddit-firecrawl-discover";
import { executeApprovedAction } from "@/lib/ops/approval-execute";
import { buildDailyStandup } from "@/lib/ops/daily-standup";
import { formatMarcPipelineSummary } from "@/lib/crm/pipeline-summary";
import { formatMarcCompanyBrief } from "@/lib/ops/company-brief";
import { getCompanyPulse } from "@/lib/ops/company-pulse";
import { formatMarcGrowthTriageSummary } from "@/lib/ops/growth-triage-summary";
import { formatMarcIngestSummary } from "@/lib/ops/ingest-summary";
import { formatMarcInstagramStatus } from "@/lib/ops/instagram-marc-summary";
import {
  formatMarcLinkedInInbox,
  formatMarcLinkedInStatus,
  marcDraftLinkedInReply,
  marcQueueLinkedInReplyApproval,
  marcSyncLinkedInInbox,
} from "@/lib/ops/marc-linkedin";
import {
  formatMarcAgencyJourney,
  formatMarcDeliveryStatus,
  marcCompleteNextMilestone,
  marcMoveDealStage,
  marcSetProjectStatus,
} from "@/lib/ops/marc-agency-journey";
import { formatMarcAgencySearch } from "@/lib/ops/marc-agency-search";
import { formatMarcRevenueSummary } from "@/lib/ops/marc-revenue-summary";
import { formatMarcFunnelSummary } from "@/lib/admin/funnel";
import { marcPromoteLeadsToCrm } from "@/lib/ops/marc-promote-crm";
import { buildMarcChatFacts } from "@/lib/ops/marc-chat-facts";
import { summarizeOutreachBatch } from "@/lib/ops/marc-fit";
import {
  applyMarcOperatorContextPatch,
  formatMarcOperatorContextReply,
} from "@/lib/ops/marc-operator-marc";
import {
  formatMarcOutcomeFunnel,
  loadMarcOutcomeFunnel,
} from "@/lib/ops/marc-outcome-funnel";
import { tryCaptureFocusFromChat } from "@/lib/ops/marc-operator-context";
import { formatMarcCalComSlots, formatMarcCalComStatus } from "@/lib/ops/marc-cal";
import {
  marcIntentPreflight,
  shouldRunMarcPreflight,
} from "@/lib/ops/marc-tool-preflight";
import { formatMarcTools, reportIntegrations } from "@/lib/ops/marc-tools";
import {
  claimApprovalById,
  finishApproval,
  listPendingApprovals,
  type OperatorApproval,
} from "@/lib/ops/approvals";
import { resolveMarcTurnIntent, type MarcTurnRouting } from "@/lib/ops/marc-tool-invoke";
import {
  classifyMarcIntent,
  pickApproval,
  type MarcIntent,
  type PendingQuestion,
} from "@/lib/ops/slack-intent";

export type MarcReply = {
  text: string;
  asked: PendingQuestion;
  later?: () => Promise<MarcReply>;
};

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

async function settleApproval(
  approval: OperatorApproval,
  decision: "approve" | "deny",
  via: "slack" | "admin" | "link" = "slack",
): Promise<MarcReply> {
  const claimed = await claimApprovalById(approval.id, decision, via === "admin" ? "link" : via);
  if (claimed.outcome === "missing") {
    return { text: "I couldn't find that one anymore.", asked: null };
  }
  if (claimed.outcome === "done") {
    if (claimed.approval.status === "denied") {
      return { text: `Held. *${claimed.approval.title}* is not going out.`, asked: null };
    }
    return {
      text: `That's already ${claimed.approval.status}. *${claimed.approval.title}*`,
      asked: null,
    };
  }
  try {
    const detail = await executeApprovedAction(claimed.approval);
    try {
      await finishApproval(claimed.approval.id, { ok: true, detail });
    } catch (error) {
      console.error("[marc] could not record approval", error);
    }
    return { text: `Done. ${detail}`, asked: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "That send failed";
    try {
      await finishApproval(claimed.approval.id, { ok: false, error: message });
    } catch (finishError) {
      console.error("[marc] could not record failure", finishError);
    }
    return {
      text: `I tried *${claimed.approval.title}* and it failed. ${message}`,
      asked: null,
    };
  }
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
  /** Where the operator is acting (admin web vs Slack). */
  via?: "slack" | "admin";
  /** Skip NL + `tool:` / JSON function parse when set. */
  intent?: MarcIntent;
  routing?: MarcTurnRouting;
  toolActionId?: string;
}): Promise<MarcReply> {
  const approvalVia = input.via === "admin" ? "admin" : "slack";
  if (!input.isOperator) return operatorRefusal(input.operatorsConfigured);

  let intent: MarcIntent;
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
    if (resolved.toolError) {
      return { text: resolved.toolError, asked: null };
    }
    intent = resolved.intent;
  }

  if (shouldRunMarcPreflight(intent)) {
    const preflight = await marcIntentPreflight(intent);
    if (!preflight.ok) {
      return { text: preflight.message, asked: null };
    }
  }

  if (intent.type === "status") {
    return statusReply(await listPendingApprovals(), await listFollowUpsDue(8));
  }

  if (intent.type === "standup") {
    return { text: await buildDailyStandup(), asked: null };
  }

  if (intent.type === "list_tools") {
    return { text: formatMarcTools(), asked: null };
  }

  if (intent.type === "integration_status") {
    return { text: await reportIntegrations(), asked: null };
  }

  if (intent.type === "pipeline") {
    return { text: await formatMarcPipelineSummary(), asked: null };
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

  if (intent.type === "ingest_summary") {
    const source =
      intent.source === "all"
        ? null
        : intent.source === "huginn"
          ? "huginn"
          : "freehire";
    return { text: await formatMarcIngestSummary(source), asked: null };
  }

  if (intent.type === "inbox_triage") {
    return { text: await formatMarcGrowthTriageSummary(), asked: null };
  }

  if (intent.type === "instagram_status") {
    return { text: await formatMarcInstagramStatus(), asked: null };
  }

  if (intent.type === "linkedin_status") {
    return { text: await formatMarcLinkedInStatus(), asked: null };
  }

  if (intent.type === "linkedin_inbox") {
    return { text: await formatMarcLinkedInInbox(), asked: null };
  }

  if (intent.type === "linkedin_sync") {
    return { text: await marcSyncLinkedInInbox(), asked: null };
  }

  if (intent.type === "linkedin_draft") {
    const draft = await marcDraftLinkedInReply(intent.hint, intent.revision);
    return { text: draft.text, asked: draft.asked };
  }

  if (intent.type === "linkedin_queue") {
    return { text: await marcQueueLinkedInReplyApproval(), asked: null };
  }

  if (intent.type === "agency_journey") {
    return { text: await formatMarcAgencyJourney(), asked: null };
  }

  if (intent.type === "delivery_status") {
    return { text: await formatMarcDeliveryStatus(), asked: null };
  }

  if (intent.type === "revenue_status") {
    return { text: await formatMarcRevenueSummary(), asked: null };
  }

  if (intent.type === "outreach_funnel") {
    const funnel = await loadMarcOutcomeFunnel(30);
    return {
      text: funnel ? formatMarcOutcomeFunnel(funnel) : "I need the database to read outreach outcomes.",
      asked: null,
    };
  }

  if (intent.type === "calcom_status") {
    return { text: await formatMarcCalComStatus(), asked: null };
  }

  if (intent.type === "calcom_slots") {
    return { text: await formatMarcCalComSlots(), asked: null };
  }

  if (intent.type === "operator_context") {
    if (intent.action === "show") {
      return { text: await formatMarcOperatorContextReply(), asked: null };
    }
    return { text: await applyMarcOperatorContextPatch(intent.patch), asked: null };
  }

  if (intent.type === "funnel_report") {
    return { text: await formatMarcFunnelSummary(intent.windowDays), asked: null };
  }

  if (intent.type === "agency_search") {
    return { text: await formatMarcAgencySearch(intent.query), asked: null };
  }

  if (intent.type === "move_stage") {
    return {
      text: await marcMoveDealStage(intent.hint, intent.stage),
      asked: null,
    };
  }

  if (intent.type === "project_status") {
    return {
      text: await marcSetProjectStatus(intent.hint, intent.status),
      asked: null,
    };
  }

  if (intent.type === "complete_milestone") {
    return {
      text: await marcCompleteNextMilestone(intent.hint),
      asked: null,
    };
  }

  if (intent.type === "promote_crm") {
    const { text, leadIds } = await marcPromoteLeadsToCrm({
      hint: intent.hint,
      count: intent.count,
    });
    if (!intent.draftOutreach || leadIds.length === 0) {
      return { text, asked: null };
    }
    return {
      text: `${text}\n\nDrafting outreach for ${leadIds.length === 1 ? "that lead" : "those leads"}…`,
      asked: null,
      later: async () => {
        const { items } = await runOutreachCampaign({
          limit: leadIds.length,
          leadIds,
          createdBy: "marc",
          delivery: "approval",
          onlyUndrafted: true,
        });
        const batch = summarizeOutreachBatch(items);
        if (batch.waiting === 0) {
          const skipNote =
            batch.lowFit > 0
              ? ` ${batch.marcLines.join(" ")}`
              : "";
          return {
            text: `They're in CRM but I couldn't draft outreach (missing email or already drafted/sent).${skipNote}`,
            asked: null,
          };
        }
        return {
          text: batch.marcLines.join("\n"),
          asked: "approval",
        };
      },
    };
  }

  if (intent.type === "discover") {
    return {
      text: "Looking for companies that need the work. I won't email anyone until you say so.",
      asked: null,
      later: async () => {
        const batch = await discoverFirecrawlBatch({
          queries: [
            "small business looking for workflow automation help",
            "founder hiring agency to automate operations",
          ],
          limitPerQuery: 6,
          redditOnly: false,
          pauseMs: 2000,
        });
        const created = batch.totals.leadsCreated;
        if (created === 0) {
          return {
            text: `Searched ${batch.totals.pagesScanned} pages. No new contacts with a real email.`,
            asked: null,
          };
        }
        return {
          text: `Found ${created} new contact${created === 1 ? "" : "s"}. Say run outreach when you want drafts. Nothing sends until you approve.`,
          asked: null,
        };
      },
    };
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

  if (intent.type === "send_followups") {
    try {
      const pending = await listPendingApprovals();
      const followUp = pending.find((item) => item.title.startsWith("Follow up"));
      if (followUp) return settleApproval(followUp, "approve", approvalVia);
      const queued = await queueDueFollowUps(8);
      if (queued.queued === 0) {
        return {
          text: "Nobody was due a bump right now. Check /admin/approvals if follow-up drafts are already waiting, or /admin/growth/outreach for due leads.",
          asked: null,
        };
      }
      const noun = queued.queued === 1 ? "bump" : "bumps";
      return {
        text: `Drafted ${queued.queued} short ${noun}. Nothing has gone out. They're on Approvals — approve when the copy looks right.`,
        asked: "followups",
      };
    } catch (error) {
      const detail = error instanceof Error ? error.message : "follow-up queue failed";
      return {
        text: `I couldn't queue follow-ups: ${detail}. Check DATABASE_URL and /admin/growth/outreach.`,
        asked: null,
      };
    }
  }

  if (intent.type === "approve" || intent.type === "deny") {
    const pending = await listPendingApprovals();
    const approval = pickApproval(pending, intent.target);
    if (!approval) {
      const which =
        intent.target === "contract_send"
          ? "an agreement"
          : intent.target === "outreach_send"
            ? "an outreach batch"
            : "anything";
      return { text: `Nothing pending for ${which}.`, asked: null };
    }
    return settleApproval(
      approval,
      intent.type === "approve" ? "approve" : "deny",
      approvalVia,
    );
  }

  if (intent.type === "run_outreach") {
    return {
      text: "Drafting a small batch now. I won't send it until you say so.",
      asked: null,
      later: async () => {
        const { items } = await runOutreachCampaign({
          limit: 8,
          createdBy: "marc",
          delivery: "approval",
        });
        const batch = summarizeOutreachBatch(items);
        if (batch.waiting === 0) {
          return {
            text:
              batch.lowFit > 0
                ? batch.marcLines.join("\n")
                : "I looked. Nothing new was ready to draft.",
            asked: null,
          };
        }
        return {
          text: batch.marcLines.join("\n"),
          asked: "approval",
        };
      },
    };
  }

  return chatReply(input.text, input.context);
}
