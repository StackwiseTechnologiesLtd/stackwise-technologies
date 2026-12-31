import {
  parseCompleteMilestoneHint,
  parseMoveStageRequest,
  parseProjectStatusRequest,
} from "@/lib/ops/marc-crm-resolve";
import { parseAgencySearchQuery } from "@/lib/ops/marc-agency-search";
import {
  isFollowUpSendPhrase,
  mentionsFollowUp,
  normalizeMarcText,
} from "@/lib/ops/marc-follow-up-intent";
import { parsePromoteRequest } from "@/lib/ops/marc-promote-crm";
import {
  isLinkedInInboxPhrase,
  isLinkedInQueuePhrase,
  isLinkedInStatusPhrase,
  isLinkedInSyncPhrase,
  parseLinkedInDraftHint,
  parseLinkedInRevisionInstruction,
} from "@/lib/ops/marc-linkedin-intent";
import {
  isOutreachFunnelPhrase,
  parseOperatorContextPatch,
  wantsOperatorContextStatus,
  type OperatorContextPatch,
} from "@/lib/ops/marc-operator-intent";
import { isCalComSlotsPhrase, isCalComStatusPhrase } from "@/lib/ops/marc-cal-intent";

function parseAgencySearchQueryFromText(text: string): string | null {
  return parseAgencySearchQuery(text);
}
import type { AgencyProjectStatus } from "@/lib/agency/types";
import type { PipelineStatus } from "@/lib/growth/types";

export type ApprovalTarget = "latest" | "contract_send" | "outreach_send" | "linkedin_reply";

export type MarcIntent =
  | { type: "send_followups" }
  | { type: "list_followups" }
  | { type: "deny"; target: ApprovalTarget }
  | { type: "approve"; target: ApprovalTarget }
  | { type: "run_outreach" }
  | { type: "discover" }
  | { type: "standup" }
  | { type: "list_tools" }
  | { type: "integration_status" }
  | { type: "pipeline" }
  | { type: "work_plan" }
  | { type: "ingest_summary"; source: "huginn" | "freehire" | "all" }
  | { type: "inbox_triage" }
  | { type: "instagram_status" }
  | { type: "instagram_inbox" }
  | { type: "linkedin_status" }
  | { type: "linkedin_inbox" }
  | { type: "linkedin_sync" }
  | { type: "linkedin_draft"; hint: string; revision: string | null }
  | { type: "linkedin_queue" }
  | { type: "promote_crm"; hint: string | null; count: number; draftOutreach: boolean }
  | { type: "agency_journey" }
  | { type: "delivery_status" }
  | { type: "revenue_status" }
  | { type: "funnel_report"; windowDays: 30 | 90 }
  | { type: "agency_search"; query: string }
  | { type: "move_stage"; hint: string | null; stage: PipelineStatus }
  | { type: "project_status"; hint: string | null; status: AgencyProjectStatus }
  | { type: "complete_milestone"; hint: string | null }
  | { type: "operator_context"; action: "show" | "patch"; patch: OperatorContextPatch }
  | { type: "outreach_funnel" }
  | { type: "ask_emma"; prompt: string; scope: "report" | "act" }
  | { type: "emma_status"; action: "status" | "cancel"; requestId: string | null }
  | { type: "calcom_status" }
  | { type: "calcom_slots" }
  | { type: "status" }
  | { type: "chat" };

export type PendingQuestion = "approval" | "followups" | "linkedin_reply" | null;

const BARE_YES =
  /^(yes|yep|yeah|approve|approved|send it|go ahead|do it|ship it)\b/;

export function slackOperatorIds(
  raw = process.env.SUPER_ADMIN_USER_IDS ?? process.env.ADMIN_USER_IDS ?? "",
): string[] {
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^U[A-Z0-9]{8,}$/.test(id));
}

function normalize(text: string): string {
  return normalizeMarcText(text);
}

function targetFrom(text: string): ApprovalTarget {
  if (/\b(agreement|contract)\b/.test(text)) return "contract_send";
  if (/\blinkedin\b/.test(text) && /\b(reply|message|draft)\b/.test(text)) return "linkedin_reply";
  if (/\boutreach\b/.test(text) || /\bemails?\b/.test(text)) return "outreach_send";
  return "latest";
}

export function classifyMarcIntent(
  text: string,
  pending: PendingQuestion = null,
): MarcIntent {
  const normalized = normalize(text);
  if (!normalized) return { type: "status" };

  if (/\b(standup|stand-up|daily report|what did we do|end of day)\b/.test(normalized)) {
    return { type: "standup" };
  }
  if (/\b(discover|find leads|look for leads|search for leads|new leads)\b/.test(normalized)) {
    return { type: "discover" };
  }
  if (
    /\b(what can you do|your tools|what do you have access to|which integrations)\b/.test(
      normalized,
    )
  ) {
    return { type: "list_tools" };
  }
  if (/\b(check integrations|integration status|are the integrations)\b/.test(normalized)) {
    return { type: "integration_status" };
  }
  if (/\bpromote\b/.test(normalized) && /\b(crm|pipeline)\b/.test(normalized)) {
    const promote = parsePromoteRequest(text);
    return { type: "promote_crm", ...promote };
  }

  const milestoneHint = parseCompleteMilestoneHint(text);
  if (
    milestoneHint &&
    /\b(milestone)\b/.test(normalized) &&
    /\b(complete|finish|mark done)\b/.test(normalized)
  ) {
    return { type: "complete_milestone", hint: milestoneHint };
  }

  const projectStatus = parseProjectStatusRequest(text);
  if (projectStatus.hint && projectStatus.status) {
    return { type: "project_status", hint: projectStatus.hint, status: projectStatus.status };
  }

  const moveStage = parseMoveStageRequest(text);
  if (moveStage.hint && moveStage.stage) {
    return { type: "move_stage", hint: moveStage.hint, stage: moveStage.stage };
  }

  if (
    /\b(agency journey|deal flow|client lifecycle|outreach to delivery|from outreach to delivery)\b/.test(
      normalized,
    )
  ) {
    return { type: "agency_journey" };
  }

  if (
    /\b(delivery status|active projects|project deliveries|milestones due|delivery queue)\b/.test(
      normalized,
    ) &&
    !/\binstagram\b/.test(normalized)
  ) {
    return { type: "delivery_status" };
  }

  if (
    /\b(revenue status|open invoices?|payment links?|cash collection|collect cash|unsigned agreements?|pending agreements?)\b/.test(
      normalized,
    ) &&
    !/\b(check integrations)\b/.test(normalized)
  ) {
    return { type: "revenue_status" };
  }

  if (isOutreachFunnelPhrase(text)) {
    return { type: "outreach_funnel" };
  }

  if (wantsOperatorContextStatus(text)) {
    return { type: "operator_context", action: "show", patch: {} };
  }

  const operatorPatch = parseOperatorContextPatch(text);
  if (operatorPatch) {
    return { type: "operator_context", action: "patch", patch: operatorPatch };
  }

  if (/\b(funnel report|pipeline funnel|conversion funnel)\b/.test(normalized)) {
    const windowDays = /\b90\b/.test(normalized) ? 90 : 30;
    return { type: "funnel_report", windowDays };
  }

  const agencySearch = parseAgencySearchQueryFromText(text);
  if (agencySearch) {
    return { type: "agency_search", query: agencySearch };
  }

  if (
    /\b(pipeline|how(?:'s| is) the pipeline|opportunities)\b/.test(normalized) ||
    (/\bcrm\b/.test(normalized) && !/\bpromote\b/.test(normalized))
  ) {
    return { type: "pipeline" };
  }
  if (
    /\b(what should i work on|work on today|recap today|today's plan|todays plan|morning brief|what matters today|company brief|operator brief)\b/.test(
      normalized,
    )
  ) {
    return { type: "work_plan" };
  }
  if (
    /\b(huginn|webhook ingest|what came from huginn|huginn ingest)\b/.test(normalized) &&
    /\b(recent|last|what|came|ingest|arrived|summary|show)\b/.test(normalized)
  ) {
    return { type: "ingest_summary", source: "huginn" };
  }
  if (/\b(freehire|job posts? ingested)\b/.test(normalized)) {
    return { type: "ingest_summary", source: "freehire" };
  }
  if (/\b(recent ingest|integration ingest|what arrived|ingest log)\b/.test(normalized)) {
    return { type: "ingest_summary", source: "all" };
  }
  if (
    /\b(triage|growth inbox|inbox leads|promote leads|leads to triage|what needs triage)\b/.test(
      normalized,
    )
  ) {
    return { type: "inbox_triage" };
  }
  if (
    /\b(instagram|ig)\b/.test(normalized) &&
    /\b(inbox|dms?|threads?)\b/.test(normalized) &&
    !/\b(check integrations|integration status)\b/.test(normalized)
  ) {
    return { type: "instagram_inbox" };
  }
  if (
    /\binstagram\b/.test(normalized) &&
    /\b(status|fail|failed|delivery|deliveries|connected)\b/.test(normalized) &&
    !/\b(check integrations|integration status)\b/.test(normalized)
  ) {
    return { type: "instagram_status" };
  }

  // Emma bridge: status/cancel before the generic status branch below.
  if (
    /\b(emma status|has emma replied|emma replied yet|check on emma)\b/.test(normalized)
  ) {
    return { type: "emma_status", action: "status", requestId: null };
  }
  if (/\bcancel\b/.test(normalized) && /\bemma\b/.test(normalized)) {
    return { type: "emma_status", action: "cancel", requestId: null };
  }
  const askEmma =
    /^(?:ask|get|tell)\s+emma\s+(?:to\s+)?(.+)$/i.exec(text.trim()) ??
    /^emma,?\s+(?:can you\s+)?(.+)$/i.exec(text.trim());
  if (askEmma?.[1]?.trim()) {
    const prompt = askEmma[1].trim();
    const scope = /\b(act on it|you can act|scope act)\b/i.test(prompt)
      ? "act"
      : "report";
    return { type: "ask_emma", prompt, scope };
  }

  if (isCalComStatusPhrase(text)) return { type: "calcom_status" };
  if (isCalComSlotsPhrase(text)) return { type: "calcom_slots" };

  if (isLinkedInSyncPhrase(text)) return { type: "linkedin_sync" };
  if (isLinkedInStatusPhrase(text)) return { type: "linkedin_status" };
  if (isLinkedInInboxPhrase(text)) return { type: "linkedin_inbox" };
  if (isLinkedInQueuePhrase(text)) return { type: "linkedin_queue" };

  const draftHint = parseLinkedInDraftHint(text);
  if (draftHint !== null) {
    return { type: "linkedin_draft", hint: draftHint, revision: null };
  }

  if (pending === "linkedin_reply") {
    const revision = parseLinkedInRevisionInstruction(text);
    if (revision) {
      return { type: "linkedin_draft", hint: "", revision };
    }
    if (isLinkedInQueuePhrase(text)) return { type: "linkedin_queue" };
  }
  if (
    /^(no|nope|deny|stop|hold off|hold|don't|do not)\b/.test(normalized) ||
    /\b(don't send|do not send|deny)\b/.test(normalized)
  ) {
    return { type: "deny", target: targetFrom(normalized) };
  }

  if (isFollowUpSendPhrase(text)) {
    return { type: "send_followups" };
  }
  if (mentionsFollowUp(normalized)) return { type: "list_followups" };

  const bareYes = BARE_YES.test(normalized) && normalized.split(" ").length <= 4;
  if (
    bareYes &&
    pending === "followups" &&
    !/\b(agreement|contract|outreach)\b/.test(normalized)
  ) {
    return { type: "send_followups" };
  }
  if (bareYes || /\bapprove\b/.test(normalized)) {
    return { type: "approve", target: targetFrom(normalized) };
  }

  if (
    /\boutreach\b/.test(normalized) &&
    /\b(run|start|draft|queue|batch)\b/.test(normalized)
  ) {
    return { type: "run_outreach" };
  }
  if (/^(outreach|run outreach)$/.test(normalized)) return { type: "run_outreach" };

  if (
    /\b(status|pending|waiting)\b/.test(normalized) ||
    /\bwhat(?:'s| is) (?:up|pending|waiting)\b/.test(normalized) ||
    /\banything (?:for me|waiting)\b/.test(normalized)
  ) {
    return { type: "status" };
  }

  if (isFollowUpSendPhrase(text)) {
    return { type: "send_followups" };
  }

  return { type: "chat" };
}

export function pickApproval<T extends { kind: string }>(
  pending: T[],
  target: ApprovalTarget,
): T | null {
  if (pending.length === 0) return null;
  if (target === "latest") return pending[0] ?? null;
  return pending.find((item) => item.kind === target) ?? null;
}
