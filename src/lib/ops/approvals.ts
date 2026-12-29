import { agencyAlertRecipients, publicSiteBase } from "@/lib/admin/agency-alert-config";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { sendEmail } from "@/lib/emails/sendEmail";
import {
  approvalDecideUrl,
  approvalSummaryHtml,
  isSlackIncomingWebhook,
  slackApprovalText,
} from "@/lib/ops/approval-message";
import {
  APPROVAL_TTL_MS,
  approvalExpired,
  hashApprovalToken,
  isApprovalToken,
  newApprovalToken,
} from "@/lib/ops/approval-token";

export type ApprovalKind = "contract_send" | "outreach_send" | "linkedin_reply";

export type ApprovalStatus =
  | "pending"
  | "running"
  | "approved"
  | "denied"
  | "failed"
  | "expired"
  | "superseded";

type ApprovalRow = {
  id: string;
  kind: string;
  resource_key: string;
  title: string;
  summary: string;
  payload: unknown;
  status: string;
  channels: string;
  decided_via: string | null;
  result_note: string | null;
  error_message: string | null;
  expires_at: string;
  decided_at: string | null;
  created_at: string;
};

export type OperatorApproval = {
  id: string;
  kind: string;
  resourceKey: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  status: ApprovalStatus;
  channels: string;
  decidedVia: string | null;
  resultNote: string | null;
  errorMessage: string | null;
  expiresAt: string;
  decidedAt: string | null;
  createdAt: string;
};

export type RequestApprovalInput = {
  kind: ApprovalKind;
  resourceKey: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
};

async function ready() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required for operator approvals");
  }
  await ensureSchema();
}

function parsePayload(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

function asStatus(value: string, expiresAt: string): ApprovalStatus {
  if (value === "pending" && approvalExpired(expiresAt)) return "expired";
  if (
    value === "pending" ||
    value === "running" ||
    value === "approved" ||
    value === "denied" ||
    value === "failed" ||
    value === "expired" ||
    value === "superseded"
  ) {
    return value;
  }
  return "failed";
}

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : "";
}

function mapRow(row: ApprovalRow): OperatorApproval {
  const expiresAt = asIso(row.expires_at);
  return {
    id: row.id,
    kind: row.kind,
    resourceKey: row.resource_key,
    title: row.title,
    summary: row.summary,
    payload: parsePayload(row.payload),
    status: asStatus(row.status, expiresAt),
    channels: row.channels,
    decidedVia: row.decided_via,
    resultNote: row.result_note,
    errorMessage: row.error_message,
    expiresAt,
    decidedAt: row.decided_at ? asIso(row.decided_at) : null,
    createdAt: asIso(row.created_at),
  };
}

async function notifyApproval(input: {
  title: string;
  summary: string;
  token: string;
}): Promise<string> {
  const base = publicSiteBase();
  const channels: string[] = [];
  const emailUrl = approvalDecideUrl(base, input.token, "email");
  const recipients = agencyAlertRecipients();

  if (recipients.length > 0) {
    const mailed = await sendEmail({
      to: recipients[0]!,
      bcc: recipients.length > 1 ? recipients.slice(1) : undefined,
      template: "ops-approval",
      version: "0.0.1",
      metadata: {
        brandSubtitle: "Needs your permission",
        headline: input.title,
        bodyText: input.summary,
        bodyHtml: approvalSummaryHtml(input.summary),
        decideUrl: emailUrl,
      },
    });
    if (mailed) channels.push("email");
  }

  const webhook = process.env.SLACK_APPROVAL_WEBHOOK_URL;
  if (isSlackIncomingWebhook(webhook)) {
    const slackUrl = approvalDecideUrl(base, input.token, "slack");
    try {
      const response = await fetch(webhook!, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: slackApprovalText({
            title: input.title,
            summary: input.summary,
            decideUrl: slackUrl,
          }),
        }),
      });
      if (response.ok) channels.push("slack");
      else console.error("[approvals] slack webhook", response.status);
    } catch (error) {
      console.error("[approvals] slack webhook failed", error);
    }
  }

  if (channels.length === 0) {
    console.info("[approvals] no mail or slack delivery", { decideUrl: emailUrl });
  }

  return channels.join(",");
}

export async function requestOperatorApproval(
  input: RequestApprovalInput,
): Promise<{ id: string; decideUrl: string }> {
  await ready();
  const sql = getSql();
  const token = newApprovalToken();
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + APPROVAL_TTL_MS).toISOString();
  const title = input.title.trim().slice(0, 180);
  const summary = input.summary.trim().slice(0, 4000);
  const resourceKey = input.resourceKey.trim().slice(0, 200);

  await sql`
    UPDATE agency_approvals
    SET
      status = 'superseded',
      decided_at = NOW(),
      result_note = 'Replaced by a newer request'
    WHERE kind = ${input.kind}
      AND resource_key = ${resourceKey}
      AND status = 'pending'
  `;

  await sql`
    INSERT INTO agency_approvals (
      id, kind, resource_key, title, summary, payload, status, token_hash,
      channels, expires_at
    ) VALUES (
      ${id}::uuid,
      ${input.kind},
      ${resourceKey},
      ${title},
      ${summary},
      ${JSON.stringify(input.payload)}::jsonb,
      'pending',
      ${hashApprovalToken(token)},
      '',
      ${expiresAt}::timestamptz
    )
  `;

  let channels = "";
  try {
    channels = await notifyApproval({ title, summary, token });
  } catch (error) {
    console.error("[approvals] notify failed", error);
  }
  if (!channels.split(",").includes("slack")) {
    // Event-driven Marc ping so the tick sweep can run rarely: polling Neon
    // for unannounced approvals keeps the DB awake and burns the free
    // CU-hour quota. Dynamic import keeps slack-post out of this module's
    // static graph (admin pages import approvals).
    try {
      const { postOpsToSlack } = await import("@/lib/ops/slack-post");
      const excerpt = summary
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 3)
        .join("\n");
      const ping = await postOpsToSlack(
        `Need a yes before this goes out.\n*${title}*\n${excerpt}\n\nSay approve or deny.`,
        { dedupeKey: `approval_slack:${id}`, deliveryKind: "approval_ping" },
      );
      if (ping.sent || ping.skippedDuplicate) {
        channels = channels ? `${channels},slack` : "slack";
      }
    } catch (error) {
      console.error("[approvals] marc ping failed", error);
    }
  }
  if (channels) {
    await sql`
      UPDATE agency_approvals
      SET channels = ${channels}
      WHERE id = ${id}::uuid
    `;
  }

  return { id, decideUrl: approvalDecideUrl(publicSiteBase(), token, "email") };
}

export async function getApprovalByToken(token: string): Promise<OperatorApproval | null> {
  if (!isApprovalToken(token)) return null;
  await ready();
  const sql = getSql();
  const rows = asRows<ApprovalRow>(
    await sql`
      SELECT
        id, kind, resource_key, title, summary, payload, status, channels,
        decided_via, result_note, error_message, expires_at, decided_at, created_at
      FROM agency_approvals
      WHERE token_hash = ${hashApprovalToken(token)}
      LIMIT 1
    `,
  );
  const row = rows[0];
  return row ? mapRow(row) : null;
}

const APPROVAL_COLUMNS = `
  id, kind, resource_key, title, summary, payload, status, channels,
  decided_via, result_note, error_message, expires_at, decided_at, created_at
`;

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function getApprovalById(id: string): Promise<OperatorApproval | null> {
  if (!isUuid(id)) return null;
  await ready();
  const sql = getSql();
  const rows = asRows<ApprovalRow>(
    await sql.query(
      `SELECT ${APPROVAL_COLUMNS} FROM agency_approvals WHERE id = $1::uuid LIMIT 1`,
      [id],
    ),
  );
  const row = rows[0];
  return row ? mapRow(row) : null;
}

export async function listPendingApprovals(): Promise<OperatorApproval[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<ApprovalRow>(
    await sql.query(
      `SELECT ${APPROVAL_COLUMNS}
       FROM agency_approvals
       WHERE status = 'pending' AND expires_at > NOW()
       ORDER BY created_at ASC
       LIMIT 20`,
    ),
  );
  return rows.map(mapRow);
}

/** Count only, capped at 20 to match listPendingApprovals().length. */
export async function countPendingApprovals(): Promise<number> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ count: number }>(
    await sql.query(
      `SELECT COUNT(*)::int AS count
       FROM (
         SELECT 1 FROM agency_approvals
         WHERE status = 'pending' AND expires_at > NOW()
         LIMIT 20
       ) pending`,
    ),
  );
  return rows[0]?.count ?? 0;
}

export async function listUnannouncedApprovals(): Promise<OperatorApproval[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<ApprovalRow>(
    await sql.query(
      `SELECT ${APPROVAL_COLUMNS}
       FROM agency_approvals
       WHERE status = 'pending'
         AND expires_at > NOW()
         AND (channels IS NULL OR channels NOT LIKE '%slack%')
       ORDER BY created_at ASC
       LIMIT 10`,
    ),
  );
  return rows.map(mapRow);
}

export async function markApprovalSlackAnnounced(id: string): Promise<void> {
  if (!isUuid(id)) return;
  await ready();
  const sql = getSql();
  await sql`
    UPDATE agency_approvals
    SET channels = CASE
      WHEN channels IS NULL OR channels = '' THEN 'slack'
      WHEN channels LIKE '%slack%' THEN channels
      ELSE channels || ',slack'
    END
    WHERE id = ${id}::uuid
  `;
}

export async function listOperatorApprovals(limit = 40): Promise<OperatorApproval[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<ApprovalRow>(
    await sql`
      SELECT
        id, kind, resource_key, title, summary, payload, status, channels,
        decided_via, result_note, error_message, expires_at, decided_at, created_at
      FROM agency_approvals
      ORDER BY created_at DESC
      LIMIT ${Math.min(100, Math.max(1, limit))}
    `,
  );
  return rows.map(mapRow);
}

export type ApprovalDecision = "approve" | "deny";

export type DecidedApproval =
  | { outcome: "ready"; approval: OperatorApproval }
  | { outcome: "done"; approval: OperatorApproval }
  | { outcome: "missing" };

async function claimKnownApproval(
  current: OperatorApproval,
  decision: ApprovalDecision,
  via: "email" | "slack" | "link",
): Promise<DecidedApproval> {
  if (current.status === "expired") {
    const sql = getSql();
    await sql`
      UPDATE agency_approvals
      SET status = 'expired', decided_at = COALESCE(decided_at, NOW())
      WHERE id = ${current.id}::uuid AND status = 'pending'
    `;
    return { outcome: "done", approval: { ...current, status: "expired" } };
  }
  if (current.status !== "pending") {
    return { outcome: "done", approval: current };
  }

  const sql = getSql();
  const next = decision === "approve" ? "running" : "denied";
  const rows = asRows<ApprovalRow>(
    await sql.query(
      `UPDATE agency_approvals
       SET status = $2, decided_via = $3, decided_at = NOW()
       WHERE id = $1::uuid AND status = 'pending'
       RETURNING ${APPROVAL_COLUMNS}`,
      [current.id, next, via],
    ),
  );
  const row = rows[0];
  if (!row) {
    const latest = await getApprovalById(current.id);
    if (!latest) return { outcome: "missing" };
    return { outcome: "done", approval: latest };
  }
  const approval = mapRow(row);
  if (decision === "deny") return { outcome: "done", approval };
  return { outcome: "ready", approval };
}

/** Claim a pending approval. `ready` means the caller should run the action. */
export async function claimApprovalDecision(
  token: string,
  decision: ApprovalDecision,
  via: "email" | "slack" | "link",
): Promise<DecidedApproval> {
  if (!isApprovalToken(token)) return { outcome: "missing" };
  await ready();
  const current = await getApprovalByToken(token);
  if (!current) return { outcome: "missing" };
  return claimKnownApproval(current, decision, via);
}

export async function getPendingApprovalForResource(
  kind: ApprovalKind,
  resourceKey: string,
): Promise<OperatorApproval | null> {
  await ready();
  const sql = getSql();
  const rows = asRows<ApprovalRow>(
    await sql`
      SELECT
        id, kind, resource_key, title, summary, payload, status, channels,
        decided_via, result_note, error_message, expires_at, decided_at, created_at
      FROM agency_approvals
      WHERE kind = ${kind}
        AND resource_key = ${resourceKey}
        AND status = 'pending'
        AND expires_at > NOW()
      ORDER BY created_at DESC
      LIMIT 1
    `,
  );
  const row = rows[0];
  return row ? mapRow(row) : null;
}

/** Same claim, for Marc in Slack. Callers must already know the sender is an operator. */
export async function claimApprovalById(
  id: string,
  decision: ApprovalDecision,
  via: "email" | "slack" | "link",
): Promise<DecidedApproval> {
  await ready();
  const current = await getApprovalById(id);
  if (!current) return { outcome: "missing" };
  return claimKnownApproval(current, decision, via);
}

export async function finishApproval(
  id: string,
  result: { ok: true; detail: string } | { ok: false; error: string },
): Promise<void> {
  await ready();
  const sql = getSql();
  if (result.ok) {
    await sql`
      UPDATE agency_approvals
      SET status = 'approved', result_note = ${result.detail.slice(0, 500)}, error_message = NULL
      WHERE id = ${id}::uuid AND status = 'running'
    `;
    return;
  }
  await sql`
    UPDATE agency_approvals
    SET status = 'failed', error_message = ${result.error.slice(0, 500)}
    WHERE id = ${id}::uuid AND status = 'running'
  `;
}
