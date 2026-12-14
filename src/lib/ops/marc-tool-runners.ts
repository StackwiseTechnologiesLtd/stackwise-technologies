import { formatMarcFunnelSummary } from "@/lib/admin/funnel";
import { formatMarcPipelineSummary } from "@/lib/crm/pipeline-summary";
import { discoverFirecrawlBatch } from "@/lib/growth/reddit-firecrawl-discover";
import { queueDueFollowUps, runOutreachCampaign } from "@/lib/growth/outreach-run";
import { formatMarcIngestSummary } from "@/lib/ops/ingest-summary";
import { formatMarcInstagramStatus } from "@/lib/ops/instagram-marc-summary";
import {
  formatMarcAgencyJourney,
  formatMarcDeliveryStatus,
  marcCompleteNextMilestone,
  marcMoveDealStage,
  marcSetProjectStatus,
} from "@/lib/ops/marc-agency-journey";
import { formatMarcAgencySearch } from "@/lib/ops/marc-agency-search";
import { formatMarcCalComSlots, formatMarcCalComStatus } from "@/lib/ops/marc-cal";
import { summarizeOutreachBatch } from "@/lib/ops/marc-fit";
import {
  formatMarcLinkedInInbox,
  formatMarcLinkedInStatus,
  marcDraftLinkedInReply,
  marcQueueLinkedInReplyApproval,
  marcSyncLinkedInInbox,
} from "@/lib/ops/marc-linkedin";
import {
  applyMarcOperatorContextPatch,
  formatMarcOperatorContextReply,
} from "@/lib/ops/marc-operator-marc";
import {
  formatMarcOutcomeFunnel,
  loadMarcOutcomeFunnel,
} from "@/lib/ops/marc-outcome-funnel";
import { marcPromoteLeadsToCrm } from "@/lib/ops/marc-promote-crm";
import { formatMarcRevenueSummary } from "@/lib/ops/marc-revenue-summary";
import type { MarcReply } from "@/lib/ops/marc-reply";
import { settleMarcApproval } from "@/lib/ops/marc-settle-approval";
import {
  runMarcRegistryAction,
  type MarcToolRunnerMap,
  type MarcToolRunContext,
} from "@/lib/ops/marc-tool-runner";
import { reportIntegrations } from "@/lib/ops/marc-tools";
import { listPendingApprovals } from "@/lib/ops/approvals";
import { pickApproval } from "@/lib/ops/slack-intent";

/**
 * Executable tool bodies (CMND `runCmd`, Activepieces `runAsyncAction`).
 * Keys must match `MarcToolDefinition.id` in `marc-tool-registry.ts`.
 */
export const MARC_TOOL_RUNNERS: MarcToolRunnerMap = {
  calcom_status: async () => ({
    text: await formatMarcCalComStatus(),
    asked: null,
  }),
  calcom_slots: async () => ({
    text: await formatMarcCalComSlots(),
    asked: null,
  }),
  linkedin_status: async () => ({
    text: await formatMarcLinkedInStatus(),
    asked: null,
  }),
  linkedin_inbox: async () => ({
    text: await formatMarcLinkedInInbox(),
    asked: null,
  }),
  linkedin_inbox_sync: async () => ({
    text: await marcSyncLinkedInInbox(),
    asked: null,
  }),
  linkedin_draft: async ({ intent }) => {
    if (intent.type !== "linkedin_draft") {
      return { text: "Wrong intent for linkedin_draft.", asked: null };
    }
    const draft = await marcDraftLinkedInReply(intent.hint, intent.revision);
    return { text: draft.text, asked: draft.asked };
  },
  linkedin_queue: async () => ({
    text: await marcQueueLinkedInReplyApproval(),
    asked: null,
  }),
  discover_leads: async () => ({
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
  }),
  run_outreach: async () => ({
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
  }),
  send_followups: async ({ approvalVia }) => {
    try {
      const pending = await listPendingApprovals();
      const followUp = pending.find((item) => item.title.startsWith("Follow up"));
      if (followUp) return settleMarcApproval(followUp, "approve", approvalVia);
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
  },
  promote_crm: async ({ intent }) => {
    if (intent.type !== "promote_crm") {
      return { text: "Wrong intent for promote_crm.", asked: null };
    }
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
          const skipNote = batch.lowFit > 0 ? ` ${batch.marcLines.join(" ")}` : "";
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
  },
  outreach_funnel: async () => {
    const funnel = await loadMarcOutcomeFunnel(30);
    return {
      text: funnel
        ? formatMarcOutcomeFunnel(funnel)
        : "I need the database to read outreach outcomes.",
      asked: null,
    };
  },
  approval_decide: async ({ intent, approvalVia }) => {
    if (intent.type !== "approve" && intent.type !== "deny") {
      return { text: "Wrong intent for approval_decide.", asked: null };
    }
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
    return settleMarcApproval(
      approval,
      intent.type === "approve" ? "approve" : "deny",
      approvalVia,
    );
  },
  pipeline_summary: async () => ({
    text: await formatMarcPipelineSummary(),
    asked: null,
  }),
  move_deal_stage: async ({ intent }) => {
    if (intent.type !== "move_stage") {
      return { text: "Wrong intent for move_deal_stage.", asked: null };
    }
    return {
      text: await marcMoveDealStage(intent.hint, intent.stage),
      asked: null,
    };
  },
  agency_search: async ({ intent }) => {
    if (intent.type !== "agency_search") {
      return { text: "Wrong intent for agency_search.", asked: null };
    }
    return {
      text: await formatMarcAgencySearch(intent.query),
      asked: null,
    };
  },
  funnel_report: async ({ intent }) => {
    if (intent.type !== "funnel_report") {
      return { text: "Wrong intent for funnel_report.", asked: null };
    }
    return {
      text: await formatMarcFunnelSummary(intent.windowDays),
      asked: null,
    };
  },
  project_status: async ({ intent }) => {
    if (intent.type !== "project_status") {
      return { text: "Wrong intent for project_status.", asked: null };
    }
    return {
      text: await marcSetProjectStatus(intent.hint, intent.status),
      asked: null,
    };
  },
  complete_milestone: async ({ intent }) => {
    if (intent.type !== "complete_milestone") {
      return { text: "Wrong intent for complete_milestone.", asked: null };
    }
    return {
      text: await marcCompleteNextMilestone(intent.hint),
      asked: null,
    };
  },
  delivery_status: async () => ({
    text: await formatMarcDeliveryStatus(),
    asked: null,
  }),
  agency_journey: async () => ({
    text: await formatMarcAgencyJourney(),
    asked: null,
  }),
  revenue_status: async () => ({
    text: await formatMarcRevenueSummary(),
    asked: null,
  }),
  ingest_summary: async ({ intent }) => {
    if (intent.type !== "ingest_summary") {
      return { text: "Wrong intent for ingest_summary.", asked: null };
    }
    const source =
      intent.source === "all" ? null : intent.source === "huginn" ? "huginn" : "freehire";
    return {
      text: await formatMarcIngestSummary(source),
      asked: null,
    };
  },
  integration_status: async () => ({
    text: await reportIntegrations(),
    asked: null,
  }),
  instagram_status: async () => ({
    text: await formatMarcInstagramStatus(),
    asked: null,
  }),
  operator_context: async ({ intent }) => {
    if (intent.type !== "operator_context") {
      return { text: "Wrong intent for operator_context.", asked: null };
    }
    if (intent.action === "show") {
      return { text: await formatMarcOperatorContextReply(), asked: null };
    }
    return { text: await applyMarcOperatorContextPatch(intent.patch), asked: null };
  },
};

export async function executeMarcRegistryTool(ctx: MarcToolRunContext): Promise<MarcReply | null> {
  return runMarcRegistryAction(ctx, MARC_TOOL_RUNNERS);
}