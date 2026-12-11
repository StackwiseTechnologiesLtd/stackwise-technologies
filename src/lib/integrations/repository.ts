import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import type { LeadSource } from "@/lib/growth/types";
import { listCredentialStatus } from "@/lib/growth/repository";
import type { PlatformCredentialStatus } from "@/lib/growth/types";
import { getInstagramOpsStatus } from "@/lib/instagram/repository";
import {
  integrationAppFlagsFromEnv,
  resolveIntegrationAppFlags,
  type IntegrationAppFlags,
} from "@/lib/integrations/app-flags";

export type { IntegrationAppFlags };

async function ready() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required");
  }
  await ensureSchema();
}

export async function recordIntegrationEvent(input: {
  leadSource: LeadSource;
  eventType: "ingest_ok" | "ingest_skipped" | "ingest_rejected";
  leadId?: string | null;
  detail?: string | null;
}): Promise<void> {
  await ready();
  const sql = getSql();
  await sql`
    INSERT INTO integration_events (id, lead_source, event_type, lead_id, detail)
    VALUES (
      ${crypto.randomUUID()}::uuid,
      ${input.leadSource},
      ${input.eventType},
      ${input.leadId ?? null}::uuid,
      ${input.detail ?? null}
    )
  `;
}

export type IntegrationServiceStatus = {
  id: LeadSource | "crm" | "instagram";
  label: string;
  configured: boolean;
  lastEventAt: string | null;
  lastSuccessAt: string | null;
  lastDetail: string | null;
};

export async function getIntegrationsStatus(options?: {
  probeFirecrawl?: boolean;
}): Promise<{
  services: IntegrationServiceStatus[];
  ingestSecretConfigured: boolean;
  appFlags: IntegrationAppFlags;
  platformSessions: PlatformCredentialStatus[];
}> {
  await ready();
  const sql = getSql();

  const rows = asRows<{
    lead_source: string;
    last_at: string;
    last_ok: string | null;
  }>(
    await sql`
      SELECT
        lead_source,
        MAX(created_at) AS last_at,
        MAX(created_at) FILTER (WHERE event_type = 'ingest_ok') AS last_ok
      FROM integration_events
      WHERE lead_source IN ('huginn', 'freehire', 'linkedin_jobs', 'manual', 'harvest')
      GROUP BY lead_source
    `,
  );

  const detailRows = asRows<{ lead_source: string; detail: string | null }>(
    await sql`
      SELECT DISTINCT ON (lead_source) lead_source, detail
      FROM integration_events
      WHERE lead_source IN ('huginn', 'freehire', 'linkedin_jobs', 'manual', 'harvest')
      ORDER BY lead_source, created_at DESC
    `,
  );

  const bySource = new Map(
    rows.map((r) => [
      r.lead_source,
      {
        last_at: r.last_at,
        last_ok: r.last_ok,
        last_detail: detailRows.find((d) => d.lead_source === r.lead_source)
          ?.detail ?? null,
      },
    ]),
  );

  const ingestSecretConfigured =
    Boolean(process.env.INTEGRATIONS_INGEST_SECRET?.trim()) ||
    Boolean(process.env.GROWTH_CONNECTOR_SECRET?.trim());

  function service(
    id: LeadSource,
    label: string,
  ): IntegrationServiceStatus {
    const row = bySource.get(id);
    const configured =
      id === "harvest" || id === "linkedin_jobs"
        ? true
        : ingestSecretConfigured;
    return {
      id,
      label,
      configured,
      lastEventAt: row?.last_at ?? null,
      lastSuccessAt: row?.last_ok ?? null,
      lastDetail: row?.last_detail ?? null,
    };
  }

  const [ig, platformSessions] = await Promise.all([
    getInstagramOpsStatus(),
    listCredentialStatus(),
  ]);
  const appFlags = options?.probeFirecrawl
    ? await resolveIntegrationAppFlags({ probeFirecrawl: true })
    : integrationAppFlagsFromEnv();

  return {
    ingestSecretConfigured,
    appFlags,
    platformSessions,
    services: [
      service("harvest", "LinkedIn / X harvest"),
      service("huginn", "Huginn webhooks"),
      service("freehire", "freehire jobs"),
      service("linkedin_jobs", "LinkedIn Jobs harvest"),
      service("manual", "Manual capture"),
      {
        id: "instagram",
        label: "Instagram DM",
        configured: ig.metaAppCount > 0 && ig.connectedAccounts > 0,
        lastEventAt: ig.lastWebhookAt,
        lastSuccessAt: ig.lastSendAt,
        lastDetail:
          ig.activeCampaigns > 0
            ? `${ig.activeCampaigns} active campaign(s) · webhook ${ig.webhookUrlPattern}`
            : ig.webhookUrlPattern,
      },
      {
        id: "crm",
        label: "CRM (in-repo)",
        configured: true,
        lastEventAt: null,
        lastSuccessAt: null,
        lastDetail: "Auto-sync on ingest",
      },
    ],
  };
}
