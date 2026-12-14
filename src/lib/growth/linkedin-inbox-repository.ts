import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type LinkedInSyncItemKind = "message" | "notification";

export type LinkedInSyncItem = {
  id: string;
  itemKind: LinkedInSyncItemKind;
  externalKey: string;
  senderLabel: string | null;
  title: string | null;
  preview: string | null;
  threadUrl: string | null;
  occurredAt: string | null;
  syncedAt: string;
};

export type LinkedInReplyDraft = {
  id: string;
  itemId: string;
  bodyText: string;
  status: string;
  revisionNotes: string | null;
  approvalId: string | null;
  createdAt: string;
  updatedAt: string;
};

type ItemRow = {
  id: string;
  item_kind: string;
  external_key: string;
  sender_label: string | null;
  title: string | null;
  preview: string | null;
  thread_url: string | null;
  occurred_at: string | null;
  synced_at: string;
};

async function ready() {
  if (!isDatabaseConfigured()) throw new Error("DATABASE_URL is required");
  await ensureSchema();
}

function mapItem(row: ItemRow): LinkedInSyncItem {
  return {
    id: row.id,
    itemKind: row.item_kind as LinkedInSyncItemKind,
    externalKey: row.external_key,
    senderLabel: row.sender_label,
    title: row.title,
    preview: row.preview,
    threadUrl: row.thread_url,
    occurredAt: row.occurred_at,
    syncedAt: row.synced_at,
  };
}

export async function upsertLinkedInSyncItems(
  items: Array<{
    itemKind: LinkedInSyncItemKind;
    externalKey: string;
    senderLabel: string | null;
    title: string | null;
    preview: string | null;
    threadUrl: string | null;
    rawJson: unknown;
  }>,
): Promise<number> {
  if (items.length === 0) return 0;
  await ready();
  const sql = getSql();
  let count = 0;
  for (const item of items) {
    await sql`
      INSERT INTO growth_linkedin_sync_items (
        item_kind, external_key, sender_label, title, preview, thread_url, raw_json, synced_at
      ) VALUES (
        ${item.itemKind},
        ${item.externalKey},
        ${item.senderLabel},
        ${item.title},
        ${item.preview},
        ${item.threadUrl},
        ${JSON.stringify(item.rawJson)}::jsonb,
        NOW()
      )
      ON CONFLICT (external_key) DO UPDATE SET
        sender_label = EXCLUDED.sender_label,
        title = EXCLUDED.title,
        preview = EXCLUDED.preview,
        thread_url = EXCLUDED.thread_url,
        raw_json = EXCLUDED.raw_json,
        synced_at = NOW()
    `;
    count += 1;
  }
  return count;
}

export async function listLinkedInSyncItems(options?: {
  kind?: LinkedInSyncItemKind;
  limit?: number;
}): Promise<LinkedInSyncItem[]> {
  if (!isDatabaseConfigured()) return [];
  await ready();
  const sql = getSql();
  const limit = Math.min(Math.max(options?.limit ?? 12, 1), 40);
  const rows = asRows<ItemRow>(
    options?.kind
      ? await sql`
          SELECT * FROM growth_linkedin_sync_items
          WHERE item_kind = ${options.kind}
          ORDER BY synced_at DESC
          LIMIT ${limit}
        `
      : await sql`
          SELECT * FROM growth_linkedin_sync_items
          ORDER BY synced_at DESC
          LIMIT ${limit}
        `,
  );
  return rows.map(mapItem);
}

export async function countLinkedInSyncItems(): Promise<{
  messages: number;
  notifications: number;
}> {
  if (!isDatabaseConfigured()) return { messages: 0, notifications: 0 };
  await ready();
  const sql = getSql();
  const rows = asRows<{ item_kind: string; count: string }>(
    await sql`
      SELECT item_kind, COUNT(*)::text AS count
      FROM growth_linkedin_sync_items
      GROUP BY item_kind
    `,
  );
  let messages = 0;
  let notifications = 0;
  for (const row of rows) {
    const n = Number(row.count) || 0;
    if (row.item_kind === "message") messages = n;
    if (row.item_kind === "notification") notifications = n;
  }
  return { messages, notifications };
}

export async function findLinkedInSyncItem(hint: string): Promise<LinkedInSyncItem | null> {
  const items = await listLinkedInSyncItems({ limit: 40 });
  const needle = hint.trim().toLowerCase();
  if (!needle) return items[0] ?? null;
  return (
    items.find(
      (item) =>
        item.senderLabel?.toLowerCase().includes(needle) ||
        item.title?.toLowerCase().includes(needle) ||
        item.preview?.toLowerCase().includes(needle),
    ) ??
    items[0] ??
    null
  );
}

export async function saveLinkedInReplyDraft(input: {
  itemId: string;
  bodyText: string;
  status?: string;
  revisionNotes?: string | null;
}): Promise<LinkedInReplyDraft> {
  await ready();
  const sql = getSql();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await sql`
    INSERT INTO growth_linkedin_reply_drafts (
      id, item_id, body_text, status, revision_notes, created_at, updated_at
    ) VALUES (
      ${id}::uuid,
      ${input.itemId}::uuid,
      ${input.bodyText},
      ${input.status ?? "pending_review"},
      ${input.revisionNotes ?? null},
      ${now}::timestamptz,
      ${now}::timestamptz
    )
  `;
  const rows = asRows<{
    id: string;
    item_id: string;
    body_text: string;
    status: string;
    revision_notes: string | null;
    approval_id: string | null;
    created_at: string;
    updated_at: string;
  }>(await sql`SELECT * FROM growth_linkedin_reply_drafts WHERE id = ${id}::uuid`);
  const row = rows[0]!;
  return {
    id: row.id,
    itemId: row.item_id,
    bodyText: row.body_text,
    status: row.status,
    revisionNotes: row.revision_notes,
    approvalId: row.approval_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getLatestLinkedInReplyDraft(): Promise<
  (LinkedInReplyDraft & { item: LinkedInSyncItem }) | null
> {
  await ready();
  const sql = getSql();
  const draftRows = asRows<{
    id: string;
    item_id: string;
    body_text: string;
    status: string;
    revision_notes: string | null;
    approval_id: string | null;
    created_at: string;
    updated_at: string;
  }>(
    await sql`
      SELECT * FROM growth_linkedin_reply_drafts
      WHERE status IN ('pending_review', 'awaiting_approval')
      ORDER BY updated_at DESC
      LIMIT 1
    `,
  );
  const draft = draftRows[0];
  if (!draft) return null;
  const itemRows = asRows<ItemRow>(
    await sql`SELECT * FROM growth_linkedin_sync_items WHERE id = ${draft.item_id}::uuid LIMIT 1`,
  );
  const item = itemRows[0];
  if (!item) return null;
  return {
    id: draft.id,
    itemId: draft.item_id,
    bodyText: draft.body_text,
    status: draft.status,
    revisionNotes: draft.revision_notes,
    approvalId: draft.approval_id,
    createdAt: draft.created_at,
    updatedAt: draft.updated_at,
    item: mapItem(item),
  };
}

export async function getLinkedInReplyDraftById(draftId: string): Promise<LinkedInReplyDraft | null> {
  await ready();
  const sql = getSql();
  const rows = asRows<{
    id: string;
    item_id: string;
    body_text: string;
    status: string;
    revision_notes: string | null;
    approval_id: string | null;
    created_at: string;
    updated_at: string;
  }>(await sql`SELECT * FROM growth_linkedin_reply_drafts WHERE id = ${draftId}::uuid LIMIT 1`);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.item_id,
    bodyText: row.body_text,
    status: row.status,
    revisionNotes: row.revision_notes,
    approvalId: row.approval_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Idempotent approve: only from `awaiting_approval` (paste-send gate, no Graph). */
export async function approveLinkedInReplyDraftOnce(
  draftId: string,
  approvalId: string,
): Promise<"approved" | "already_approved" | "not_claimable"> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      UPDATE growth_linkedin_reply_drafts
      SET status = 'approved', approval_id = ${approvalId}::uuid, updated_at = NOW()
      WHERE id = ${draftId}::uuid
        AND status = 'awaiting_approval'
        AND (approval_id IS NULL OR approval_id = ${approvalId}::uuid)
      RETURNING id
    `,
  );
  if (rows[0]) return "approved";

  const current = await getLinkedInReplyDraftById(draftId);
  if (current?.status === "approved") return "already_approved";
  return "not_claimable";
}

export async function updateLinkedInReplyDraft(
  draftId: string,
  patch: { bodyText?: string; status?: string; revisionNotes?: string | null; approvalId?: string },
): Promise<LinkedInReplyDraft | null> {
  await ready();
  const sql = getSql();
  const rows = asRows<{
    id: string;
    item_id: string;
    body_text: string;
    status: string;
    revision_notes: string | null;
    approval_id: string | null;
    created_at: string;
    updated_at: string;
  }>(
    await sql`
      UPDATE growth_linkedin_reply_drafts
      SET
        body_text = COALESCE(${patch.bodyText ?? null}, body_text),
        status = COALESCE(${patch.status ?? null}, status),
        revision_notes = COALESCE(${patch.revisionNotes ?? null}, revision_notes),
        approval_id = COALESCE(${patch.approvalId ?? null}::uuid, approval_id),
        updated_at = NOW()
      WHERE id = ${draftId}::uuid
      RETURNING *
    `,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.item_id,
    bodyText: row.body_text,
    status: row.status,
    revisionNotes: row.revision_notes,
    approvalId: row.approval_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}