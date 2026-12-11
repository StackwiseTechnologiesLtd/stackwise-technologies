import { crmAutoPipelineMinScore } from "@/lib/crm/auto-sync";
import { syncIngestedLeadToCrm } from "@/lib/crm/sync-from-ingest";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { recordIntegrationEvent } from "@/lib/integrations/repository";

export type InstagramGrowthBridgeInput = {
  deliveryId: string;
  campaignName: string;
  recipientUsername: string | null;
  recipientIgsid: string | null;
  accountId: string;
  triggerType: string;
  mediaId?: string | null;
};

/** Idempotent: one growth_leads row per delivery id (Phase 6.4.1). */
export async function bridgeInstagramDeliveryToGrowth(
  input: InstagramGrowthBridgeInput,
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();

  const existing = asRows<{ id: string }>(
    await sql`
      SELECT l.id
      FROM growth_leads l
      INNER JOIN growth_signals s ON s.id = l.signal_id
      WHERE s.raw_payload->>'instagram_delivery_id' = ${input.deliveryId}
      LIMIT 1
    `,
  );
  if (existing[0]?.id) return existing[0].id;

  const accountRows = asRows<{ username: string | null }>(
    await sql`
      SELECT username FROM instagram_accounts WHERE id = ${input.accountId}::uuid LIMIT 1
    `,
  );
  const accountUsername = accountRows[0]?.username ?? null;

  const handle = input.recipientUsername?.replace(/^@/, "") ?? null;
  const displayName = handle ? `@${handle}` : "Instagram contact";
  const profileUrl = handle ? `https://instagram.com/${handle}` : null;
  const bodyText = `IG auto-DM: ${input.campaignName} (${input.triggerType}) via @${accountUsername ?? "account"}`;
  const signalId = crypto.randomUUID();
  const leadId = crypto.randomUUID();
  const now = new Date().toISOString();
  const compositeScore = crmAutoPipelineMinScore();

  await sql`
    INSERT INTO growth_signals (
      id, platform, source_url, author_name, author_handle, author_profile_url,
      role_title, company_name, body_text, context_summary, raw_payload,
      ingested_at, posted_at, lead_source
    ) VALUES (
      ${signalId}::uuid,
      ${"instagram"},
      ${input.mediaId ? `https://instagram.com/p/${input.mediaId}` : null},
      ${displayName},
      ${handle},
      ${profileUrl},
      ${null},
      ${null},
      ${bodyText},
      ${input.recipientIgsid ? `igsid:${input.recipientIgsid}` : null},
      ${JSON.stringify({
        instagram_delivery_id: input.deliveryId,
        campaign: input.campaignName,
        trigger_type: input.triggerType,
      })}::jsonb,
      ${now}::timestamptz,
      ${now}::timestamptz,
      ${"instagram"}
    )
  `;

  await sql`
    INSERT INTO growth_leads (
      id, signal_id, full_name, role_title, company_name, profile_url, email, platform,
      icp_score, intent_score, composite_score, score_reasons, pipeline_status,
      profile_summary, lead_source, created_at, updated_at
    ) VALUES (
      ${leadId}::uuid,
      ${signalId}::uuid,
      ${displayName},
      ${null},
      ${null},
      ${profileUrl},
      ${null},
      ${"instagram"},
      ${50},
      ${60},
      ${compositeScore},
      ${JSON.stringify(["instagram_dm", input.campaignName])}::jsonb,
      'new',
      ${bodyText},
      ${"instagram"},
      ${now}::timestamptz,
      ${now}::timestamptz
    )
  `;

  try {
    await recordIntegrationEvent({
      leadSource: "manual",
      eventType: "ingest_ok",
      leadId,
      detail: `instagram delivery ${input.deliveryId}`,
    });
  } catch (error) {
    console.error("[instagram] integration event", error);
  }

  await syncIngestedLeadToCrm(leadId, "instagram", compositeScore);
  return leadId;
}