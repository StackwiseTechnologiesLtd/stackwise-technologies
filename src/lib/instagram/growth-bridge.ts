import { crmAutoPipelineMinScore } from "@/lib/crm/auto-sync";
import { promoteGrowthLeadToCrm } from "@/lib/crm/repository";
import { syncIngestedLeadToCrm } from "@/lib/crm/sync-from-ingest";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { getInstagramConversation } from "@/lib/instagram/inbox-repository";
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

export type InstagramConversationBridgeInput = {
  conversationId: string;
  accountId: string;
  participantUsername: string | null;
  participantIgsid: string;
  lastMessagePreview: string | null;
};

async function findInstagramLeadByIgsid(igsid: string): Promise<string | null> {
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      SELECT l.id
      FROM growth_leads l
      INNER JOIN growth_signals s ON s.id = l.signal_id
      WHERE l.platform = ${"instagram"}
        AND s.context_summary = ${`igsid:${igsid}`}
      ORDER BY l.created_at DESC
      LIMIT 1
    `,
  );
  return rows[0]?.id ?? null;
}

/** Idempotent: one growth_leads row per inbox conversation (Phase 6.4.3). Reuses auto-DM lead when IGSID matches. */
export async function bridgeInstagramConversationToGrowth(
  input: InstagramConversationBridgeInput,
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();

  const byIgsid = await findInstagramLeadByIgsid(input.participantIgsid);
  if (byIgsid) return byIgsid;

  const sql = getSql();
  const existing = asRows<{ id: string }>(
    await sql`
      SELECT l.id
      FROM growth_leads l
      INNER JOIN growth_signals s ON s.id = l.signal_id
      WHERE s.raw_payload->>'instagram_conversation_id' = ${input.conversationId}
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

  const handle = input.participantUsername?.replace(/^@/, "") ?? null;
  const displayName = handle ? `@${handle}` : "Instagram contact";
  const profileUrl = handle ? `https://instagram.com/${handle}` : null;
  const preview = input.lastMessagePreview?.trim() || "Inbox thread";
  const bodyText = `IG inbox: ${preview.slice(0, 200)} (via @${accountUsername ?? "account"})`;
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
      ${profileUrl},
      ${displayName},
      ${handle},
      ${profileUrl},
      ${null},
      ${null},
      ${bodyText},
      ${`igsid:${input.participantIgsid}`},
      ${JSON.stringify({
        instagram_conversation_id: input.conversationId,
        account_id: input.accountId,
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
      ${55},
      ${compositeScore},
      ${JSON.stringify(["instagram_inbox"])}::jsonb,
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
      detail: `instagram conversation ${input.conversationId}`,
    });
  } catch (error) {
    console.error("[instagram] integration event", error);
  }

  await syncIngestedLeadToCrm(leadId, "instagram", compositeScore);
  return leadId;
}

/** Growth lead + CRM opportunity from an inbox thread (6.4.T3). */
export async function promoteInstagramConversationToCrm(conversationId: string): Promise<{
  growthLeadId: string;
  opportunityId: string;
  crmHref: string;
}> {
  const conversation = await getInstagramConversation(conversationId);
  if (!conversation) {
    throw new Error("Conversation not found or not eligible for inbox promote");
  }

  const growthLeadId = await bridgeInstagramConversationToGrowth({
    conversationId: conversation.id,
    accountId: conversation.accountId,
    participantUsername: conversation.participantUsername,
    participantIgsid: conversation.participantIgsid,
    lastMessagePreview: conversation.lastMessagePreview,
  });
  if (!growthLeadId) {
    throw new Error("DATABASE_URL is required to promote Instagram threads");
  }

  const detail = await promoteGrowthLeadToCrm(growthLeadId, {
    activityNote: "IG inbox: operator promoted thread to CRM",
    force: true,
  });

  return {
    growthLeadId,
    opportunityId: detail.opportunity.id,
    crmHref: `/admin/crm/opportunities/${detail.opportunity.id}`,
  };
}