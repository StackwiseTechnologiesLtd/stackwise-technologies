import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

async function ready() {
  if (!isDatabaseConfigured()) return false;
  await ensureSchema();
  return true;
}

export type MarcMessageRole = "user" | "marc" | "system" | "emma";
export type MarcMessageSource = "slack" | "admin" | "emma-bridge";

export type MarcConversationRow = {
  id: string;
  title: string;
  slackChannelId: string | null;
  slackThreadTs: string | null;
  adminOwnerEmail: string | null;
  lastMessageAt: string;
  createdAt: string;
};

export type MarcMessageRow = {
  id: string;
  conversationId: string;
  role: MarcMessageRole;
  source: MarcMessageSource;
  body: string;
  slackChannelId: string | null;
  slackMessageTs: string | null;
  slackClientMsgId: string | null;
  adminEmail: string | null;
  createdAt: string;
};

export type MarcConversationListItem = MarcConversationRow & {
  preview: string | null;
  messageCount: number;
};

function mapConversation(row: {
  id: string;
  title: string;
  slack_channel_id: string | null;
  slack_thread_ts: string | null;
  admin_owner_email: string | null;
  last_message_at: string;
  created_at: string;
}): MarcConversationRow {
  return {
    id: row.id,
    title: row.title,
    slackChannelId: row.slack_channel_id,
    slackThreadTs: row.slack_thread_ts,
    adminOwnerEmail: row.admin_owner_email,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
  };
}

function mapMessage(row: {
  id: string;
  conversation_id: string;
  role: string;
  source: string;
  body: string;
  slack_channel_id: string | null;
  slack_message_ts: string | null;
  slack_client_msg_id: string | null;
  admin_email: string | null;
  created_at: string;
}): MarcMessageRow {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role as MarcMessageRole,
    source: row.source as MarcMessageSource,
    body: row.body,
    slackChannelId: row.slack_channel_id,
    slackMessageTs: row.slack_message_ts,
    slackClientMsgId: row.slack_client_msg_id,
    adminEmail: row.admin_email,
    createdAt: row.created_at,
  };
}

/** @returns false when this Slack event was already stored (retry / duplicate socket). */
export async function claimInboundSlackMessage(input: {
  channelId: string;
  messageTs: string;
  clientMsgId?: string | null;
}): Promise<boolean> {
  if (!(await ready())) return true;
  const sql = getSql();
  const dedupeKey = input.clientMsgId?.trim()
    ? `inbound:client:${input.clientMsgId}`
    : `inbound:${input.channelId}:${input.messageTs}`;
  const claimed = await tryClaimMarcSlackDelivery({
    dedupeKey,
    deliveryKind: "inbound_slack",
    bodyPreview: `inbound ${input.channelId}`,
  });
  return claimed;
}

/** Insert delivery row; false if dedupe_key already exists (do not send again). */
export async function tryClaimMarcSlackDelivery(input: {
  dedupeKey: string;
  deliveryKind: string;
  dayKey?: string | null;
  bodyPreview?: string | null;
  conversationId?: string | null;
}): Promise<boolean> {
  if (!(await ready())) return true;
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      INSERT INTO marc_slack_deliveries (
        id, dedupe_key, delivery_kind, day_key, body_preview, conversation_id
      ) VALUES (
        ${crypto.randomUUID()}::uuid,
        ${input.dedupeKey},
        ${input.deliveryKind},
        ${input.dayKey ?? null},
        ${input.bodyPreview?.slice(0, 500) ?? null},
        ${input.conversationId ?? null}::uuid
      )
      ON CONFLICT (dedupe_key) DO NOTHING
      RETURNING id
    `,
  );
  return rows.length > 0;
}

/** Undo a claim when Slack API failed so the next cron can retry. */
export async function releaseMarcSlackDelivery(dedupeKey: string): Promise<void> {
  if (!(await ready())) return;
  const sql = getSql();
  await sql`
    DELETE FROM marc_slack_deliveries
    WHERE dedupe_key = ${dedupeKey}
  `;
}

export async function recordMarcSlackDeliveryMeta(
  dedupeKey: string,
  meta: { slackChannelId?: string; slackMessageTs?: string },
): Promise<void> {
  if (!(await ready())) return;
  const sql = getSql();
  await sql`
    UPDATE marc_slack_deliveries
    SET
      slack_channel_id = COALESCE(${meta.slackChannelId ?? null}, slack_channel_id),
      slack_message_ts = COALESCE(${meta.slackMessageTs ?? null}, slack_message_ts)
    WHERE dedupe_key = ${dedupeKey}
  `;
}

export async function findOrCreateSlackConversation(input: {
  channelId: string;
  threadTs?: string | null;
  title?: string;
}): Promise<MarcConversationRow | null> {
  if (!(await ready())) return null;
  const sql = getSql();
  const existing = asRows<{
    id: string;
    title: string;
    slack_channel_id: string | null;
    slack_thread_ts: string | null;
    admin_owner_email: string | null;
    last_message_at: string;
    created_at: string;
  }>(
    await sql`
      SELECT id, title, slack_channel_id, slack_thread_ts, admin_owner_email,
        last_message_at, created_at
      FROM marc_conversations
      WHERE slack_channel_id = ${input.channelId}
      LIMIT 1
    `,
  );
  if (existing[0]) return mapConversation(existing[0]);

  const id = crypto.randomUUID();
  const title = input.title?.trim() || "Slack with Marc";
  const inserted = asRows<{
    id: string;
    title: string;
    slack_channel_id: string | null;
    slack_thread_ts: string | null;
    admin_owner_email: string | null;
    last_message_at: string;
    created_at: string;
  }>(
    await sql`
      INSERT INTO marc_conversations (
        id, title, slack_channel_id, slack_thread_ts, last_message_at
      ) VALUES (
        ${id}::uuid,
        ${title},
        ${input.channelId},
        ${input.threadTs ?? null},
        NOW()
      )
      RETURNING id, title, slack_channel_id, slack_thread_ts, admin_owner_email,
        last_message_at, created_at
    `,
  );
  return inserted[0] ? mapConversation(inserted[0]) : null;
}

export async function findOrCreateAdminConversation(input: {
  conversationId?: string | null;
  adminEmail: string;
  title?: string;
}): Promise<MarcConversationRow | null> {
  if (!(await ready())) return null;
  const sql = getSql();
  if (input.conversationId) {
    const row = asRows<{
      id: string;
      title: string;
      slack_channel_id: string | null;
      slack_thread_ts: string | null;
      admin_owner_email: string | null;
      last_message_at: string;
      created_at: string;
    }>(
      await sql`
        SELECT id, title, slack_channel_id, slack_thread_ts, admin_owner_email,
          last_message_at, created_at
        FROM marc_conversations
        WHERE id = ${input.conversationId}::uuid
        LIMIT 1
      `,
    );
    if (row[0]) return mapConversation(row[0]);
  }

  const id = crypto.randomUUID();
  const title = input.title?.trim() || "Admin chat";
  const inserted = asRows<{
    id: string;
    title: string;
    slack_channel_id: string | null;
    slack_thread_ts: string | null;
    admin_owner_email: string | null;
    last_message_at: string;
    created_at: string;
  }>(
    await sql`
      INSERT INTO marc_conversations (id, title, admin_owner_email, last_message_at)
      VALUES (${id}::uuid, ${title}, ${input.adminEmail}, NOW())
      RETURNING id, title, slack_channel_id, slack_thread_ts, admin_owner_email,
        last_message_at, created_at
    `,
  );
  return inserted[0] ? mapConversation(inserted[0]) : null;
}

export async function appendMarcMessage(input: {
  conversationId: string;
  role: MarcMessageRole;
  source: MarcMessageSource;
  body: string;
  slackChannelId?: string | null;
  slackMessageTs?: string | null;
  slackClientMsgId?: string | null;
  adminEmail?: string | null;
  traceJson?: Record<string, unknown> | null;
}): Promise<MarcMessageRow | null> {
  if (!(await ready())) return null;
  const sql = getSql();
  const id = crypto.randomUUID();
  const rows = asRows<{
    id: string;
    conversation_id: string;
    role: string;
    source: string;
    body: string;
    slack_channel_id: string | null;
    slack_message_ts: string | null;
    slack_client_msg_id: string | null;
    admin_email: string | null;
    created_at: string;
  }>(
    await sql`
      INSERT INTO marc_messages (
        id, conversation_id, role, source, body,
        slack_channel_id, slack_message_ts, slack_client_msg_id, admin_email, trace_json
      ) VALUES (
        ${id}::uuid,
        ${input.conversationId}::uuid,
        ${input.role},
        ${input.source},
        ${input.body},
        ${input.slackChannelId ?? null},
        ${input.slackMessageTs ?? null},
        ${input.slackClientMsgId ?? null},
        ${input.adminEmail ?? null},
        ${input.traceJson ? JSON.stringify(input.traceJson) : null}::jsonb
      )
      RETURNING id, conversation_id, role, source, body, slack_channel_id,
        slack_message_ts, slack_client_msg_id, admin_email, created_at
    `,
  );
  await sql`
    UPDATE marc_conversations
    SET last_message_at = NOW()
    WHERE id = ${input.conversationId}::uuid
  `;
  return rows[0] ? mapMessage(rows[0]) : null;
}

export async function listMarcConversations(limit = 40): Promise<MarcConversationListItem[]> {
  if (!(await ready())) return [];
  const sql = getSql();
  const rows = asRows<{
    id: string;
    title: string;
    slack_channel_id: string | null;
    slack_thread_ts: string | null;
    admin_owner_email: string | null;
    last_message_at: string;
    created_at: string;
    preview: string | null;
    message_count: number;
  }>(
    await sql`
      SELECT
        c.id,
        c.title,
        c.slack_channel_id,
        c.slack_thread_ts,
        c.admin_owner_email,
        c.last_message_at,
        c.created_at,
        (
          SELECT m.body
          FROM marc_messages m
          WHERE m.conversation_id = c.id
          ORDER BY m.created_at DESC
          LIMIT 1
        ) AS preview,
        (
          SELECT COUNT(*)::int FROM marc_messages m WHERE m.conversation_id = c.id
        ) AS message_count
      FROM marc_conversations c
      ORDER BY c.last_message_at DESC
      LIMIT ${limit}
    `,
  );
  return rows.map((row) => ({
    ...mapConversation(row),
    preview: row.preview,
    messageCount: row.message_count,
  }));
}

export async function getMarcConversationWithMessages(
  conversationId: string,
): Promise<{ conversation: MarcConversationRow; messages: MarcMessageRow[] } | null> {
  if (!(await ready())) return null;
  const sql = getSql();
  const conv = asRows<{
    id: string;
    title: string;
    slack_channel_id: string | null;
    slack_thread_ts: string | null;
    admin_owner_email: string | null;
    last_message_at: string;
    created_at: string;
  }>(
    await sql`
      SELECT id, title, slack_channel_id, slack_thread_ts, admin_owner_email,
        last_message_at, created_at
      FROM marc_conversations
      WHERE id = ${conversationId}::uuid
      LIMIT 1
    `,
  );
  if (!conv[0]) return null;
  const messages = asRows<{
    id: string;
    conversation_id: string;
    role: string;
    source: string;
    body: string;
    slack_channel_id: string | null;
    slack_message_ts: string | null;
    slack_client_msg_id: string | null;
    admin_email: string | null;
    created_at: string;
  }>(
    await sql`
      SELECT id, conversation_id, role, source, body, slack_channel_id,
        slack_message_ts, slack_client_msg_id, admin_email, created_at
      FROM marc_messages
      WHERE conversation_id = ${conversationId}::uuid
      ORDER BY created_at ASC
      LIMIT 200
    `,
  );
  return {
    conversation: mapConversation(conv[0]),
    messages: messages.map(mapMessage),
  };
}

export type MarcSlackDeliveryRow = {
  id: string;
  dedupeKey: string;
  deliveryKind: string;
  dayKey: string | null;
  slackChannelId: string | null;
  slackMessageTs: string | null;
  bodyPreview: string | null;
  conversationId: string | null;
  createdAt: string;
};

export async function listMarcSlackDeliveries(input?: {
  limit?: number;
  dayKey?: string | null;
  deliveryKind?: string | null;
}): Promise<MarcSlackDeliveryRow[]> {
  if (!(await ready())) return [];
  const sql = getSql();
  const limit = Math.min(Math.max(input?.limit ?? 40, 1), 100);
  const dayKey = input?.dayKey?.trim() || null;
  const kind = input?.deliveryKind?.trim() || null;

  const rows = asRows<{
    id: string;
    dedupe_key: string;
    delivery_kind: string;
    day_key: string | null;
    slack_channel_id: string | null;
    slack_message_ts: string | null;
    body_preview: string | null;
    conversation_id: string | null;
    created_at: string;
  }>(
    dayKey && kind
      ? await sql`
          SELECT id, dedupe_key, delivery_kind, day_key, slack_channel_id,
            slack_message_ts, body_preview, conversation_id, created_at
          FROM marc_slack_deliveries
          WHERE day_key = ${dayKey} AND delivery_kind = ${kind}
          ORDER BY created_at DESC
          LIMIT ${limit}
        `
      : dayKey
        ? await sql`
            SELECT id, dedupe_key, delivery_kind, day_key, slack_channel_id,
              slack_message_ts, body_preview, conversation_id, created_at
            FROM marc_slack_deliveries
            WHERE day_key = ${dayKey}
            ORDER BY created_at DESC
            LIMIT ${limit}
          `
        : kind
          ? await sql`
              SELECT id, dedupe_key, delivery_kind, day_key, slack_channel_id,
                slack_message_ts, body_preview, conversation_id, created_at
              FROM marc_slack_deliveries
              WHERE delivery_kind = ${kind}
              ORDER BY created_at DESC
              LIMIT ${limit}
            `
          : await sql`
              SELECT id, dedupe_key, delivery_kind, day_key, slack_channel_id,
                slack_message_ts, body_preview, conversation_id, created_at
              FROM marc_slack_deliveries
              ORDER BY created_at DESC
              LIMIT ${limit}
            `,
  );

  return rows.map((row) => ({
    id: row.id,
    dedupeKey: row.dedupe_key,
    deliveryKind: row.delivery_kind,
    dayKey: row.day_key,
    slackChannelId: row.slack_channel_id,
    slackMessageTs: row.slack_message_ts,
    bodyPreview: row.body_preview,
    conversationId: row.conversation_id,
    createdAt: row.created_at,
  }));
}

export function slackDeepLink(channelId: string): string {
  const team = process.env.MARC_SLACK_TEAM_ID?.trim();
  if (team) {
    return `https://slack.com/app_redirect?team=${encodeURIComponent(team)}&channel=${encodeURIComponent(channelId)}`;
  }
  return `https://slack.com/app_redirect?channel=${encodeURIComponent(channelId)}`;
}