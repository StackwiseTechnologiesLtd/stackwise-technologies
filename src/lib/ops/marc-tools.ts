import { hasCalComApiKey } from "@/lib/integrations/cal-com";
import {
  formatCredentialHealthLines,
  listIntegrationCredentials,
} from "@/lib/integrations/credentials/credentials";
import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { bookingUrl } from "@/lib/booking";
import type { MarcToolGate } from "@/lib/ops/marc-tool-definition";
import { MARC_INTEGRATION_GROUPS } from "@/lib/ops/marc-tool-registry-legacy";

export type { MarcToolGate };

export type MarcTool = {
  id: string;
  name: string;
  does: string;
  gate: MarcToolGate;
  actionIds: readonly string[];
};

/** Operator-facing integration list — derived from `MARC_INTEGRATION_GROUPS`. */
export const MARC_TOOLS: MarcTool[] = MARC_INTEGRATION_GROUPS.map((group) => ({
  id: group.id,
  name: group.name,
  does: group.does,
  gate: group.gate,
  actionIds: group.actionIds,
}));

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
  const calLine = (await hasCalComApiKey())
    ? `• Cal.com API — ready; say next slots (synced with Google via Cal.com)`
    : `• Cal.com — public link only (${bookingUrl().slice(0, 48)}…); add a Cal.com key in Admin → Integrations credentials for slot reads`;
  let credentialLines: string[];
  try {
    credentialLines = formatCredentialHealthLines(
      await listIntegrationCredentials(),
    );
  } catch {
    credentialLines = ["• Credentials store — unavailable right now"];
  }
  const lines = [
    formatIntegrationReport(status.services),
    ...formatPlatformSessionLines(status.platformSessions),
    calLine,
    ...credentialLines,
  ];
  return lines.join("\n");
}