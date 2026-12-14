import { isCalComApiConfigured } from "@/lib/integrations/cal-com";
import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { bookingUrl } from "@/lib/booking";

/** How far Marc may go without an admin. */
export type MarcToolGate = "does" | "asks" | "reads";

export type MarcTool = {
  id: string;
  name: string;
  does: string;
  gate: MarcToolGate;
  /** marc-tool-contract-registry ids (params + env + rules). */
  contractIds?: readonly string[];
};

/**
 * What Marc can touch. A new integration is another row.
 * `does` runs now. `asks` drafts and waits on Approvals. `reads` can look, not act.
 */
export const MARC_TOOLS: MarcTool[] = [
  {
    id: "web_search",
    name: "Web search",
    does: "Find companies with one visible friction and a real email.",
    gate: "does",
    contractIds: ["discover_leads"],
  },
  {
    id: "slack",
    name: "Slack",
    does: "Send you the morning note and ask before a client send.",
    gate: "does",
    contractIds: ["integration_status", "operator_context"],
  },
  {
    id: "email",
    name: "Email",
    does: "Draft outreach and follow-ups from the company address.",
    gate: "asks",
    contractIds: ["run_outreach", "send_followups", "approval_decide"],
  },
  {
    id: "agreements",
    name: "Agreements",
    does: "Send a finished agreement to the client.",
    gate: "asks",
    contractIds: ["approval_decide", "agency_journey"],
  },
  {
    id: "huginn",
    name: "Huginn",
    does: "See leads that arrived by webhook (say what came from Huginn).",
    gate: "reads",
    contractIds: ["ingest_summary"],
  },
  {
    id: "freehire",
    name: "freehire",
    does: "See job posts that were ingested (recent freehire ingests).",
    gate: "reads",
    contractIds: ["ingest_summary"],
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    does: "LinkedIn status, synced messages/notifications (after dev sync), draft DMs, queue reply for approval (you paste send).",
    gate: "asks",
    contractIds: [
      "linkedin_status",
      "linkedin_inbox",
      "linkedin_inbox_sync",
      "linkedin_draft",
      "linkedin_queue",
      "approval_decide",
    ],
  },
  {
    id: "instagram",
    name: "Instagram",
    does: "See connection, delivery health, and inbox (say instagram status).",
    gate: "reads",
    contractIds: ["instagram_status"],
  },
  {
    id: "calcom",
    name: "Cal.com",
    does: "Discovery scheduling (Google-backed): cal.com status, next slots; booking link in outreach.",
    gate: "reads",
    contractIds: ["calcom_status", "calcom_slots"],
  },
  {
    id: "crm",
    name: "CRM",
    does: "Read pipeline counts; promote top fits; move deal stages (e.g. move Acme to booked, mark Acme as won).",
    gate: "does",
    contractIds: ["pipeline_summary", "promote_crm", "move_deal_stage"],
  },
  {
    id: "projects",
    name: "Delivery projects",
    does: "Agency journey summary, active projects, complete milestones, set project status.",
    gate: "does",
    contractIds: [
      "agency_journey",
      "delivery_status",
      "project_status",
      "complete_milestone",
    ],
  },
  {
    id: "contracts",
    name: "Agreement queue",
    does: "See agreements awaiting signature in the journey brief; sends still wait on Approvals.",
    gate: "reads",
    contractIds: ["agency_journey"],
  },
  {
    id: "payments",
    name: "Invoices & Paystack",
    does: "Open payment links, drafts, paid-in-last-30-days (say revenue status or open invoices).",
    gate: "reads",
    contractIds: ["revenue_status"],
  },
  {
    id: "agency_funnel",
    name: "Pipeline funnel",
    does: "30/90 day new-by-stage and sources (say funnel report).",
    gate: "reads",
    contractIds: ["funnel_report", "outreach_funnel"],
  },
  {
    id: "agency_search",
    name: "Agency search",
    does: "Look up CRM, invoices, projects, agreements (search agency for Acme).",
    gate: "reads",
    contractIds: ["agency_search"],
  },
];

const GATE_LABEL: Record<MarcToolGate, string> = {
  does: "I do these",
  asks: "I draft these and wait for a yes",
  reads: "I can check these, and I don't act in them yet",
};

export function formatMarcTools(tools: MarcTool[] = MARC_TOOLS): string {
  const lines = ["I can use these on the company's behalf.", ""];
  for (const gate of ["does", "asks", "reads"] as const) {
    const group = tools.filter((tool) => tool.gate === gate);
    if (group.length === 0) continue;
    lines.push(`*${GATE_LABEL[gate]}*`);
    for (const tool of group) lines.push(`• ${tool.name} — ${tool.does}`);
    lines.push("");
  }
  lines.push(
    "Say check integrations for connection health, or what should I work on today for the operator brief.",
  );
  return lines.join("\n").trim();
}

function heard(iso: string | Date | null): string {
  if (!iso) return "nothing in yet";
  const text =
    iso instanceof Date
      ? iso.toISOString()
      : typeof iso === "string"
        ? iso
        : String(iso);
  return text.slice(0, 16).replace("T", " ");
}

export function formatIntegrationReport(
  services: Array<{ label: string; configured: boolean; lastSuccessAt: string | null }>,
): string {
  if (services.length === 0) return "I can't see any integrations.";
  const lines = ["Integrations"];
  for (const service of services) {
    const state = service.configured ? "ready" : "not connected";
    lines.push(`• ${service.label} — ${state}, last success ${heard(service.lastSuccessAt)}`);
  }
  return lines.join("\n");
}

function formatPlatformSessionLines(
  sessions: Awaited<ReturnType<typeof getIntegrationsStatus>>["platformSessions"],
): string[] {
  return sessions.map((row) => {
    const label = row.platform === "linkedin" ? "LinkedIn sign-in" : "X sign-in";
    const who = row.connectedAccountLabel?.trim();
    if (!row.connected) {
      return `• ${label} — not connected`;
    }
    const state =
      row.sessionStatus === "active"
        ? "active"
        : `${row.sessionStatus}${row.lastError ? ` (${row.lastError})` : ""}`;
    return `• ${label} — ${state}${who ? ` as ${who}` : ""}`;
  });
}

export async function reportIntegrations(): Promise<string> {
  const status = await getIntegrationsStatus();
  const calLine = isCalComApiConfigured()
    ? `• Cal.com API — ready; say next slots (synced with Google via Cal.com)`
    : `• Cal.com — public link only (${bookingUrl().slice(0, 48)}…); set CAL_COM_API_KEY for slot reads`;
  const lines = [
    formatIntegrationReport(status.services),
    ...formatPlatformSessionLines(status.platformSessions),
    calLine,
  ];
  return lines.join("\n");
}
