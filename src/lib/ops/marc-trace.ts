import { classifyMarcIntent, type MarcIntent, type PendingQuestion } from "@/lib/ops/slack-intent";

export type MarcToolStep = { icon: "mail" | "search" | "doc"; label: string };

export type MarcTrace = { working: string; toolLabel?: string; steps?: MarcToolStep[] };

export function workingMessage(intent: MarcIntent, userText?: string): string {
  if (intent.type === "chat" && userText?.trim()) {
    const short =
      userText.length > 56 ? `${userText.slice(0, 53).trim()}…` : userText.trim();
    return `I'm reading "${short}" as a question about your live workspace, so I'll check what's here first.`;
  }
  switch (intent.type) {
    case "discover":
      return "I'll search for companies with one visible friction and a contact email.";
    case "status":
      return "I'm pulling what's waiting on you and what moved lately.";
    case "integration_status":
      return "I'll check which integrations are wired and what Marc can use.";
    case "pipeline":
      return "I'll pull live CRM pipeline counts.";
    case "work_plan":
      return "I'll build today's brief from approvals, pipeline, and inbox triage.";
    case "ingest_summary":
      return "I'll read the latest rows from the integration ingest log.";
    case "inbox_triage":
      return "I'll list Growth leads that still need triage.";
    case "instagram_status":
      return "I'll check Instagram connection and recent delivery health.";
    case "instagram_inbox":
      return "I'll summarize recent Instagram DM threads from the inbox cache.";
    case "linkedin_status":
      return "I'll check LinkedIn sign-in and what's synced into the inbox cache.";
    case "linkedin_inbox":
      return "I'll list the latest LinkedIn messages and notifications from the last sync.";
    case "linkedin_sync":
      return "I'll pull LinkedIn messages and notifications with the connected session.";
    case "linkedin_draft":
      return intent.revision
        ? "I'll revise the LinkedIn draft with your edits."
        : "I'll draft a LinkedIn reply from the synced thread.";
    case "linkedin_queue":
      return "I'll queue this LinkedIn reply for your sign-off before you paste it.";
    case "agency_journey":
      return "I'll summarize reach-out → agreement → delivery from live CRM, contracts, and projects.";
    case "delivery_status":
      return "I'll list active projects and milestones that are due soon.";
    case "revenue_status":
      return "I'll read open payment links, drafts, and agreements waiting on clients.";
    case "outreach_funnel":
      return "I'll read drafted → sent → replied outreach for the last 30 days.";
    case "operator_context":
      return intent.action === "show"
        ? "I'll read your saved Marc focus."
        : "I'll save that operator context for future drafts.";
    case "calcom_status":
      return "I'll check Cal.com and your default booking event.";
    case "calcom_slots":
      return "I'll pull the next openings from Cal.com (your Google calendar).";
    case "funnel_report":
      return `I'll summarize the pipeline funnel for the last ${intent.windowDays} days.`;
    case "agency_search":
      return `I'll search the agency workspace for “${intent.query}”.`;
    case "move_stage":
      return `I'll move that CRM deal to ${intent.stage}.`;
    case "project_status":
      return `I'll set that delivery project to ${intent.status}.`;
    case "complete_milestone":
      return "I'll complete the next open milestone on that project.";
    case "promote_crm":
      return intent.draftOutreach
        ? intent.count > 1
          ? `I'll promote the top ${intent.count} Growth leads to CRM and draft outreach for your yes.`
          : "I'll promote that Growth lead to CRM and draft outreach for your yes."
        : intent.count > 1
          ? `I'll promote the top ${intent.count} Growth leads into the CRM pipeline.`
          : "I'll promote that Growth lead into the CRM pipeline.";
    case "list_followups":
      return "I'll list who is due a follow-up bump and read recent outreach.";
    case "run_outreach":
      return "I'll draft outreach from the newest leads and queue it for your yes.";
    case "list_tools":
      return "I'll lay out what Marc can use and what still needs a human yes.";
    case "standup":
      return "I'll build today's standup from live numbers.";
    case "approve":
    case "deny":
      return "I'll update that approval from your instruction.";
    case "send_followups":
      return "I'll see who's due a bump, draft the follow-ups, and queue them for your yes — nothing sends until you approve.";
    default:
      return "I'm reading that in the context of your live workspace and will answer from what's here.";
  }
}

export function toolLabelForIntent(intent: MarcIntent): string | undefined {
  switch (intent.type) {
    case "discover":
      return "Searched the web for leads";
    case "status":
      return "Checked workspace records";
    case "integration_status":
      return "Checked integrations";
    case "pipeline":
      return "Read CRM pipeline";
    case "work_plan":
      return "Built company brief";
    case "ingest_summary":
      return "Read ingest log";
    case "inbox_triage":
      return "Read Growth triage";
    case "instagram_status":
      return "Checked Instagram";
    case "instagram_inbox":
      return "Read Instagram inbox";
    case "linkedin_status":
      return "Checked LinkedIn";
    case "linkedin_inbox":
      return "Read LinkedIn inbox";
    case "linkedin_sync":
      return "Synced LinkedIn inbox";
    case "linkedin_draft":
      return "Drafted LinkedIn reply";
    case "linkedin_queue":
      return "Queued LinkedIn reply";
    case "agency_journey":
      return "Read agency journey";
    case "delivery_status":
      return "Read delivery queue";
    case "revenue_status":
      return "Read revenue queue";
    case "outreach_funnel":
      return "Read outreach funnel";
    case "operator_context":
      return "Updated operator context";
    case "calcom_status":
      return "Checked Cal.com";
    case "calcom_slots":
      return "Read Cal.com slots";
    case "funnel_report":
      return "Read pipeline funnel";
    case "agency_search":
      return "Searched agency workspace";
    case "move_stage":
      return "Updated CRM stage";
    case "project_status":
      return "Updated project status";
    case "complete_milestone":
      return "Completed milestone";
    case "promote_crm":
      return "Promoted to CRM";
    case "list_followups":
      return "Listed follow-ups";
    case "run_outreach":
      return "Drafted outreach";
    case "send_followups":
      return "Queued follow-ups";
    case "approve":
    case "deny":
      return "Updated approval";
    case "standup":
      return "Built daily standup";
    default:
      return undefined;
  }
}

export function toolStepsForIntent(intent: MarcIntent): MarcToolStep[] {
  switch (intent.type) {
    case "status":
      return [
        { icon: "search", label: "Checked workspace records" },
        { icon: "doc", label: "Checking what's still open" },
      ];
    case "list_followups":
      return [
        { icon: "mail", label: "Read recent conversations" },
        { icon: "search", label: "Listed follow-ups" },
      ];
    case "chat":
      return [
        { icon: "search", label: "Reading live workspace" },
        { icon: "doc", label: "Composing reply" },
      ];
    case "discover":
      return [{ icon: "search", label: "Searched the web for leads" }];
    case "integration_status":
      return [{ icon: "search", label: "Checked integrations" }];
    case "run_outreach":
      return [
        { icon: "search", label: "Drafted outreach" },
        { icon: "mail", label: "Queued letters for approval" },
      ];
    case "promote_crm":
      return intent.draftOutreach
        ? [
            { icon: "doc", label: "Promoted to CRM" },
            { icon: "mail", label: "Drafted outreach for approval" },
          ]
        : [
            {
              icon: "doc",
              label:
                intent.count > 1 ? `Promoted ${intent.count} leads to CRM` : "Promoted to CRM",
            },
          ];
    case "move_stage":
      return [{ icon: "doc", label: "Updated CRM deal stage" }];
    case "project_status":
    case "complete_milestone":
      return [{ icon: "doc", label: "Updated delivery project" }];
    case "agency_journey":
      return [
        { icon: "search", label: "Read CRM funnel" },
        { icon: "doc", label: "Read agreements and projects" },
      ];
    case "delivery_status":
      return [{ icon: "search", label: "Read active projects" }];
    case "revenue_status":
      return [{ icon: "search", label: "Read invoices and agreements" }];
    case "funnel_report":
      return [{ icon: "search", label: "Read pipeline funnel" }];
    case "agency_search":
      return [{ icon: "search", label: "Searched agency workspace" }];
    case "pipeline":
      return [{ icon: "search", label: "Read CRM pipeline" }];
    case "list_tools":
      return [{ icon: "doc", label: "Listed Marc's tools" }];
    case "send_followups":
      return [
        { icon: "search", label: "Checked what's waiting on you" },
        { icon: "mail", label: "Listed due follow-ups" },
        { icon: "mail", label: "Drafted bumps for approval" },
      ];
    case "linkedin_inbox":
      return [{ icon: "search", label: "Read LinkedIn inbox" }];
    case "linkedin_sync":
      return [{ icon: "search", label: "Synced LinkedIn inbox" }];
    case "linkedin_draft":
      return [
        { icon: "doc", label: "Read synced thread" },
        { icon: "mail", label: "Drafted LinkedIn reply" },
      ];
    case "linkedin_queue":
      return [{ icon: "mail", label: "Queued LinkedIn reply for approval" }];
    default: {
      const label = toolLabelForIntent(intent);
      return label ? [{ icon: "search", label }] : [];
    }
  }
}

export function buildMarcTrace(intent: MarcIntent, userText?: string): MarcTrace {
  const steps = toolStepsForIntent(intent);
  return {
    working: workingMessage(intent, userText),
    toolLabel: steps[0]?.label ?? toolLabelForIntent(intent),
    steps,
  };
}

export function buildMarcTraceForText(text: string, pending: PendingQuestion): MarcTrace {
  return buildMarcTrace(classifyMarcIntent(text, pending), text);
}

export function marcToolCount(trace: MarcTrace): number {
  if (trace.steps && trace.steps.length > 0) return trace.steps.length;
  return trace.toolLabel ? 1 : 0;
}

export function processingPreview(text: string): string {
  const line = text.split(/\n/).find((row) => row.trim())?.trim() ?? text.trim();
  const cut = line.length > 160 ? `${line.slice(0, 157).trim()}…` : line;
  return `Putting it together: ${cut}`;
}

export function splitMarcReply(text: string): { intro: string; body: string | null; draftTitle: string | null } {
  const trimmed = text.trim();
  if (!trimmed) return { intro: "", body: null, draftTitle: null };
  if (trimmed.length < 90 || !trimmed.includes("\n")) {
    return { intro: trimmed, body: null, draftTitle: null };
  }
  const parts = trimmed.split(/\n\n/);
  const intro = parts[0]?.trim() ?? trimmed;
  const body = parts.slice(1).join("\n\n").trim();
  if (body.length < 30) return { intro: trimmed, body: null, draftTitle: null };
  const nameMatch = intro.match(/draft to ([^.]+)/i);
  const draftTitle = nameMatch?.[1]?.trim()
    ? `Draft to ${nameMatch[1].trim()}`
    : intro.length < 48
      ? intro
      : "Draft";
  return { intro, body, draftTitle };
}