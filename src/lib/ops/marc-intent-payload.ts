import type { AgencyProjectStatus } from "@/lib/agency/types";
import type { PipelineStatus } from "@/lib/growth/types";
import type { MarcIntent } from "@/lib/ops/slack-intent";

/** Flat field bag used by contract validation (CMND argumentSchema). */
export type MarcIntentPayload = Record<string, unknown>;

export function marcIntentFieldPayload(intent: MarcIntent): MarcIntentPayload {
  switch (intent.type) {
    case "linkedin_draft":
      return { hint: intent.hint, revision: intent.revision };
    case "promote_crm":
      return {
        hint: intent.hint,
        count: intent.count,
        draftOutreach: intent.draftOutreach,
      };
    case "move_stage":
      return { hint: intent.hint, stage: intent.stage };
    case "project_status":
      return { hint: intent.hint, status: intent.status };
    case "complete_milestone":
      return { hint: intent.hint };
    case "agency_search":
      return { query: intent.query };
    case "ask_emma":
      return { prompt: intent.prompt, scope: intent.scope };
    case "emma_status":
      return { action: intent.action, request_id: intent.requestId };
    case "funnel_report":
      return { windowDays: intent.windowDays };
    case "ingest_summary":
      return { source: intent.source };
    case "operator_context":
      return {
        action: intent.action,
        focus: intent.patch.focus,
        toneNotes: intent.patch.toneNotes,
        neverSay: intent.patch.neverSay,
        notes: intent.patch.notes,
      };
    case "approve":
    case "deny":
      return { target: intent.target };
  }
  return {};
}

export const MARC_PIPELINE_STAGE_VALUES = [
  "new",
  "reviewed",
  "outreach",
  "replied",
  "booked",
  "won",
  "lost",
  "not_a_fit",
] as const satisfies readonly PipelineStatus[];

export const MARC_PROJECT_STATUS_VALUES = [
  "planned",
  "active",
  "blocked",
  "delivered",
  "archived",
] as const satisfies readonly AgencyProjectStatus[];

export const MARC_APPROVAL_TARGET_VALUES = [
  "latest",
  "contract_send",
  "outreach_send",
  "linkedin_reply",
] as const;

export const MARC_INGEST_SOURCE_VALUES = ["huginn", "freehire", "all"] as const;