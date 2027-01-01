import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { appendMarcMessage } from "@/lib/ops/marc-conversations-repository";
import { setEmmaPendingFlag } from "@/lib/ops/emma-bridge/pending-flag";

/**
 * Emma bridge queue (migration 0050). See docs/ops/EMMA_BRIDGE_DESIGN.md.
 * Every function throws on DB failure; callers must not claim success when
 * a row was not written.
 */

export type EmmaBridgeScope = "report" | "act";
export type EmmaBridgeStatus =
  | "queued"
  | "claimed"
  | "done"
  | "failed"
  | "expired"
  | "cancelled";

export type EmmaBridgeContextSnapshot = {
  conversationTitle?: string;
  source?: string;
  messages?: { role: string; body: string }[];
};

export type EmmaBridgeRequest = {
  id: string;
  conversationId: string;
  requestedBy: string;
  prompt: string;
  scope: EmmaBridgeScope;
  context: EmmaBridgeContextSnapshot;
  status: EmmaBridgeStatus;
  resultText: string | null;
  resultMessageId: string | null;
  errorText: string | null;
  expiresAt: string;
  claimExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export const EMMA_BRIDGE_MAX_PROMPT_CHARS = 4000;
export const EMMA_BRIDGE_MAX_RESULT_CHARS = 20000;
export const EMMA_BRIDGE_MAX_QUEUED_PER_CONVERSATION = 5;
export const EMMA_BRIDGE_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;
export const EMMA_BRIDGE_CLAIM_LEASE_MS = 60 * 60 * 1000;

type Row = {
  id: string;
  conversation_id: string;
  requested_by: string;
  prompt: string;
  scope: string;
  context_json: EmmaBridgeContextSnapshot | null;
  status: string;
  result_text: string | null;
  result_message_id: string | null;
  error_text: string | null;
  expires_at: string | Date;
  claim_expires_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

function iso(value: string | Date | null): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapRow(row: Row): EmmaBridgeRequest {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    requestedBy: row.requested_by,
    prompt: row.prompt,
    scope: row.scope === "act" ? "act" : "report",
    context: row.context_json ?? {},
    status: row.status as EmmaBridgeStatus,
    resultText: row.result_text,
    resultMessageId: row.result_message_id,
    errorText: row.error_text,
    expiresAt: iso(row.expires_at) ?? "",
    claimExpiresAt: iso(row.claim_expires_at),
    createdAt: iso(row.created_at) ?? "",
    updatedAt: iso(row.updated_at) ?? "",
  };
}

const COLUMNS = `id, conversation_id, requested_by, prompt, scope, context_json,
  status, result_text, result_message_id, error_text, expires_at,
  claim_expires_at, created_at, updated_at`;

async function ready(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured");
  }
  await ensureSchema();
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Recompute the DO pending flag from the queue (queued + unexpired). */
export async function refreshEmmaPendingFlag(): Promise<boolean> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ n: number }>(
    await sql`
      SELECT COUNT(*)::int AS n FROM emma_bridge_requests
      WHERE status = 'queued' AND expires_at > NOW()
    `,
  );
  const pending = (rows[0]?.n ?? 0) > 0;
  await setEmmaPendingFlag(pending);
  return pending;
}

export type EnqueueResult =
  | { ok: true; request: EmmaBridgeRequest; duplicate: boolean }
  | { ok: false; reason: "queue_full" };

export async function enqueueEmmaRequest(input: {
  conversationId: string;
  requestedBy: string;
  prompt: string;
  scope: EmmaBridgeScope;
  context: EmmaBridgeContextSnapshot;
  idempotencyKey: string;
}): Promise<EnqueueResult> {
  await ready();
  const sql = getSql();

  const existing = asRows<Row>(
    await sql.query(
      `SELECT ${COLUMNS} FROM emma_bridge_requests WHERE idempotency_key = $1 LIMIT 1`,
      [input.idempotencyKey],
    ),
  );
  if (existing[0]) {
    return { ok: true, request: mapRow(existing[0]), duplicate: true };
  }

  const counts = asRows<{ n: number }>(
    await sql`
      SELECT COUNT(*)::int AS n FROM emma_bridge_requests
      WHERE conversation_id = ${input.conversationId}::uuid
        AND status IN ('queued', 'claimed')
    `,
  );
  if ((counts[0]?.n ?? 0) >= EMMA_BRIDGE_MAX_QUEUED_PER_CONVERSATION) {
    return { ok: false, reason: "queue_full" };
  }

  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + EMMA_BRIDGE_REQUEST_TTL_MS).toISOString();
  const inserted = asRows<Row>(
    await sql.query(
      `INSERT INTO emma_bridge_requests (
         id, conversation_id, requested_by, prompt, scope, context_json,
         status, idempotency_key, expires_at
       ) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::jsonb, 'queued', $7, $8::timestamptz)
       ON CONFLICT (idempotency_key) DO NOTHING
       RETURNING ${COLUMNS}`,
      [
        id,
        input.conversationId,
        input.requestedBy,
        input.prompt.slice(0, EMMA_BRIDGE_MAX_PROMPT_CHARS),
        input.scope,
        JSON.stringify(input.context ?? {}),
        input.idempotencyKey,
        expiresAt,
      ],
    ),
  );
  if (!inserted[0]) {
    // Lost an idempotency race: return the winner's row.
    const winner = asRows<Row>(
      await sql.query(
        `SELECT ${COLUMNS} FROM emma_bridge_requests WHERE idempotency_key = $1 LIMIT 1`,
        [input.idempotencyKey],
      ),
    );
    if (winner[0]) return { ok: true, request: mapRow(winner[0]), duplicate: true };
    throw new Error("Emma bridge enqueue failed");
  }
  await setEmmaPendingFlag(true);
  return { ok: true, request: mapRow(inserted[0]), duplicate: false };
}

/**
 * Claim the oldest queued request. One active claim at a time (v1):
 * returns null while a previous claim lease is still live. Expired leases
 * return to the queue first; their old claim tokens stop working because
 * the hash is replaced on reclaim.
 */
export async function claimNextEmmaRequest(): Promise<{
  request: EmmaBridgeRequest;
  claimToken: string;
} | null> {
  await ready();
  const sql = getSql();
  await expireEmmaRequests();

  await sql`
    UPDATE emma_bridge_requests
    SET status = 'queued', claim_token_hash = NULL, claimed_at = NULL,
        claim_expires_at = NULL, updated_at = NOW()
    WHERE status = 'claimed' AND claim_expires_at IS NOT NULL
      AND claim_expires_at <= NOW()
  `;

  const claimToken = randomToken();
  const claimTokenHash = await sha256Hex(claimToken);
  const claimExpiresAt = new Date(
    Date.now() + EMMA_BRIDGE_CLAIM_LEASE_MS,
  ).toISOString();
  const rows = asRows<Row>(
    await sql.query(
      `UPDATE emma_bridge_requests
       SET status = 'claimed', claim_token_hash = $1, claimed_at = NOW(),
           claim_expires_at = $2::timestamptz, updated_at = NOW()
       WHERE id = (
         SELECT id FROM emma_bridge_requests
         WHERE status = 'queued' AND expires_at > NOW()
         ORDER BY created_at ASC
         LIMIT 1
       )
       AND NOT EXISTS (
         SELECT 1 FROM emma_bridge_requests
         WHERE status = 'claimed' AND claim_expires_at > NOW()
       )
       RETURNING ${COLUMNS}`,
      [claimTokenHash, claimExpiresAt],
    ),
  );
  await refreshEmmaPendingFlag();
  if (!rows[0]) return null;
  return { request: mapRow(rows[0]), claimToken };
}

async function findById(id: string): Promise<(Row & { claim_token_hash: string | null }) | null> {
  const sql = getSql();
  const rows = asRows<Row & { claim_token_hash: string | null }>(
    await sql.query(
      `SELECT ${COLUMNS}, claim_token_hash FROM emma_bridge_requests WHERE id = $1::uuid LIMIT 1`,
      [id],
    ),
  );
  return rows[0] ?? null;
}

export type CompleteResult =
  | { ok: true; request: EmmaBridgeRequest; duplicate: boolean }
  | { ok: false; reason: "not_found" | "bad_claim_token" | "not_claimed" | "result_too_long" };

function promptReference(prompt: string): string {
  const firstLine = prompt.split("\n").map((line) => line.trim()).filter(Boolean)[0] ?? "";
  return firstLine.length > 140 ? `${firstLine.slice(0, 137)}...` : firstLine;
}

export async function completeEmmaRequest(input: {
  requestId: string;
  claimToken: string;
  resultText: string;
}): Promise<CompleteResult> {
  await ready();
  if (input.resultText.length > EMMA_BRIDGE_MAX_RESULT_CHARS) {
    return { ok: false, reason: "result_too_long" };
  }
  const row = await findById(input.requestId);
  if (!row) return { ok: false, reason: "not_found" };
  const tokenHash = await sha256Hex(input.claimToken);
  if (!row.claim_token_hash || row.claim_token_hash !== tokenHash) {
    return { ok: false, reason: "bad_claim_token" };
  }
  if (row.status === "done") {
    return { ok: true, request: mapRow(row), duplicate: true };
  }
  if (row.status !== "claimed") return { ok: false, reason: "not_claimed" };

  const message = await appendMarcMessage({
    conversationId: row.conversation_id,
    role: "emma",
    source: "emma-bridge",
    body: `Emma reply to: ${promptReference(row.prompt)}\n\n${input.resultText}`,
    traceJson: { via: "emma-bridge", request_id: row.id },
  });
  const sql = getSql();
  const updated = asRows<Row>(
    await sql.query(
      `UPDATE emma_bridge_requests
       SET status = 'done', result_text = $2, result_message_id = $3::uuid,
           updated_at = NOW()
       WHERE id = $1::uuid AND status = 'claimed'
       RETURNING ${COLUMNS}`,
      [row.id, input.resultText, message?.id ?? null],
    ),
  );
  await refreshEmmaPendingFlag();
  if (!updated[0]) {
    const current = await findById(row.id);
    if (current?.status === "done") {
      return { ok: true, request: mapRow(current), duplicate: true };
    }
    throw new Error("Emma bridge complete failed");
  }
  return { ok: true, request: mapRow(updated[0]), duplicate: false };
}

export type HeartbeatResult =
  | { ok: true; request: EmmaBridgeRequest }
  | {
      ok: false;
      reason: "not_found" | "bad_claim_token" | "not_claimed" | "lease_expired";
    };

/**
 * Extend a live claim lease by EMMA_BRIDGE_CLAIM_LEASE_MS from now, for
 * work that runs past the initial lease. One atomic UPDATE guarded by
 * status, claim token hash, and an unexpired lease; a miss is classified
 * with a follow-up read (best effort, like complete/fail).
 */
export async function extendEmmaClaim(input: {
  requestId: string;
  claimToken: string;
}): Promise<HeartbeatResult> {
  await ready();
  const tokenHash = await sha256Hex(input.claimToken);
  const claimExpiresAt = new Date(
    Date.now() + EMMA_BRIDGE_CLAIM_LEASE_MS,
  ).toISOString();
  const sql = getSql();
  const updated = asRows<Row>(
    await sql.query(
      `UPDATE emma_bridge_requests
       SET claim_expires_at = $3::timestamptz, updated_at = NOW()
       WHERE id = $1::uuid AND status = 'claimed'
         AND claim_token_hash = $2 AND claim_expires_at > NOW()
       RETURNING ${COLUMNS}`,
      [input.requestId, tokenHash, claimExpiresAt],
    ),
  );
  if (updated[0]) return { ok: true, request: mapRow(updated[0]) };

  const row = await findById(input.requestId);
  if (!row) return { ok: false, reason: "not_found" };
  if (!row.claim_token_hash || row.claim_token_hash !== tokenHash) {
    return { ok: false, reason: "bad_claim_token" };
  }
  if (row.status !== "claimed") return { ok: false, reason: "not_claimed" };
  return { ok: false, reason: "lease_expired" };
}

export async function failEmmaRequest(input: {
  requestId: string;
  claimToken: string;
  errorText: string;
}): Promise<CompleteResult> {
  await ready();
  const row = await findById(input.requestId);
  if (!row) return { ok: false, reason: "not_found" };
  const tokenHash = await sha256Hex(input.claimToken);
  if (!row.claim_token_hash || row.claim_token_hash !== tokenHash) {
    return { ok: false, reason: "bad_claim_token" };
  }
  if (row.status === "failed") {
    return { ok: true, request: mapRow(row), duplicate: true };
  }
  if (row.status !== "claimed") return { ok: false, reason: "not_claimed" };

  const errorText = input.errorText.slice(0, 2000);
  await appendMarcMessage({
    conversationId: row.conversation_id,
    role: "emma",
    source: "emma-bridge",
    body: `Emma could not finish: ${promptReference(row.prompt)}\n\n${errorText}`,
    traceJson: { via: "emma-bridge", request_id: row.id, failed: true },
  });
  const sql = getSql();
  const updated = asRows<Row>(
    await sql.query(
      `UPDATE emma_bridge_requests
       SET status = 'failed', error_text = $2, updated_at = NOW()
       WHERE id = $1::uuid AND status = 'claimed'
       RETURNING ${COLUMNS}`,
      [row.id, errorText],
    ),
  );
  await refreshEmmaPendingFlag();
  if (!updated[0]) throw new Error("Emma bridge fail update failed");
  return { ok: true, request: mapRow(updated[0]), duplicate: false };
}

/**
 * Expire queued requests past their TTL and post a short message into each
 * conversation. Callers gate this on the pending flag so idle ticks do not
 * query Neon.
 */
export async function expireEmmaRequests(): Promise<EmmaBridgeRequest[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<Row>(
    await sql.query(
      `UPDATE emma_bridge_requests
       SET status = 'expired', updated_at = NOW()
       WHERE status = 'queued' AND expires_at <= NOW()
       RETURNING ${COLUMNS}`,
    ),
  );
  for (const row of rows) {
    await appendMarcMessage({
      conversationId: row.conversation_id,
      role: "emma",
      source: "emma-bridge",
      body: `Emma request expired without being picked up: ${promptReference(row.prompt)}\n\nShe may be offline. Ask again, or ask Emma directly.`,
      traceJson: { via: "emma-bridge", request_id: row.id, expired: true },
    });
  }
  if (rows.length > 0) await refreshEmmaPendingFlag();
  return rows.map(mapRow);
}

export async function listEmmaRequests(input: {
  requestedBy: string;
  limit?: number;
}): Promise<EmmaBridgeRequest[]> {
  await ready();
  const sql = getSql();
  const limit = Math.min(Math.max(input.limit ?? 5, 1), 20);
  const rows = asRows<Row>(
    await sql.query(
      `SELECT ${COLUMNS} FROM emma_bridge_requests
       WHERE requested_by = $1
       ORDER BY created_at DESC LIMIT $2`,
      [input.requestedBy, limit],
    ),
  );
  return rows.map(mapRow);
}

export type CancelResult =
  | { ok: true; request: EmmaBridgeRequest }
  | { ok: false; reason: "not_found" | "not_queued"; status?: EmmaBridgeStatus };

export async function cancelEmmaRequest(input: {
  requestedBy: string;
  requestId?: string | null;
}): Promise<CancelResult> {
  await ready();
  const sql = getSql();
  const target = input.requestId
    ? asRows<Row>(
        await sql.query(
          `SELECT ${COLUMNS} FROM emma_bridge_requests
           WHERE id = $1::uuid AND requested_by = $2 LIMIT 1`,
          [input.requestId, input.requestedBy],
        ),
      )[0]
    : asRows<Row>(
        await sql.query(
          `SELECT ${COLUMNS} FROM emma_bridge_requests
           WHERE requested_by = $1 AND status IN ('queued', 'claimed')
           ORDER BY created_at DESC LIMIT 1`,
          [input.requestedBy],
        ),
      )[0];
  if (!target) return { ok: false, reason: "not_found" };
  if (target.status !== "queued") {
    return { ok: false, reason: "not_queued", status: target.status as EmmaBridgeStatus };
  }
  const updated = asRows<Row>(
    await sql.query(
      `UPDATE emma_bridge_requests
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1::uuid AND status = 'queued'
       RETURNING ${COLUMNS}`,
      [target.id],
    ),
  );
  await refreshEmmaPendingFlag();
  if (!updated[0]) {
    return { ok: false, reason: "not_queued", status: "claimed" };
  }
  return { ok: true, request: mapRow(updated[0]) };
}
