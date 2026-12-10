import { classifyMarcIntent, type MarcIntent, type PendingQuestion } from "@/lib/ops/slack-intent";

export type MarcTrace = { working: string; toolLabel?: string };

export function workingMessage(intent: MarcIntent): string {
  switch (intent.type) {
    case "discover":
      return "I'll search for companies with one visible friction and a contact email.";
    case "status":
      return "I'm pulling what's waiting on you and what moved lately.";
    case "integration_status":
      return "I'll check which integrations are wired and what Marc can use.";
    case "list_followups":
      return "I'll list who is due a follow-up bump.";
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
      return "I'll queue follow-up bumps for your yes.";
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

export function buildMarcTrace(intent: MarcIntent): MarcTrace {
  return {
    working: workingMessage(intent),
    toolLabel: toolLabelForIntent(intent),
  };
}

export function buildMarcTraceForText(text: string, pending: PendingQuestion): MarcTrace {
  return buildMarcTrace(classifyMarcIntent(text, pending));
}

export function processingPreview(text: string): string {
  const line = text.split(/\n/).find((row) => row.trim())?.trim() ?? text.trim();
  const cut = line.length > 160 ? `${line.slice(0, 157).trim()}…` : line;
  return `Putting it together: ${cut}`;
}