import fs from "node:fs";
import path from "node:path";
import { formatOutreachCsv, formatOutreachMarkdown } from "@/lib/growth/outreach-export";
import { buildPersonalizedEmailDraft } from "@/lib/growth/personalized-email-draft";
import { chooseOutreachVoice, outreachAddressee } from "@/lib/growth/outreach-voice";
import { validateRecipientEmail } from "@/lib/growth/recipient-email";
import {
  outreachResponseStatuses,
  type GrowthOutreachItem,
  type GrowthOutreachRun,
  type OutreachResponseStatus,
  type OutreachTotals,
  type RunOutreachOptions,
} from "@/lib/growth/outreach-types";
import type { GrowthPlatform } from "@/lib/growth/types";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { outreachSendMode } from "@/lib/growth/outreach-send-mode";
import { getIcpConfig } from "@/lib/growth/repository";
import { trySendGrowthOutreachEmail } from "@/lib/growth/outreach-send-one";
import { requestOperatorApproval } from "@/lib/ops/approvals";
import { assessOutreachLeadFit, formatMarcFitBlock } from "@/lib/ops/marc-fit";

async function ready() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required for the growth engine");
  }
  await ensureSchema();
}

function parseReasons(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

type LeadOutreachRow = {
  id: string;
  full_name: string;
  role_title: string | null;
  company_name: string | null;
  profile_url: string | null;
  email: string | null;
  platform: string | null;
  composite_score: number;
  score_reasons: unknown;
  profile_summary: string | null;
  body_text: string | null;
  context_summary: string | null;
  crm_email: string | null;
  lead_source: string | null;
};

type RunRow = {
  id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  totals: OutreachTotals;
  created_by: string | null;
};

type ItemRow = {
  id: string;
  run_id: string;
  lead_id: string | null;
  recipient_name: string | null;
  recipient_email: string | null;
  company_name: string | null;
  profile_url: string | null;
  subject_line: string;
  body_text: string;
  status: string;
  error_message: string | null;
  sent_at: string | null;
  used_ai: boolean;
  created_at: string;
  response_status: string;
  response_marked_at: string | null;
  response_notes: string | null;
};

function mapRun(row: RunRow): GrowthOutreachRun {
  return {
    id: row.id,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    totals: row.totals ?? {
      processed: 0,
      sent: 0,
      no_email: 0,
      invalid_email: 0,
      failed: 0,
      used_ai: 0,
    },
    createdBy: row.created_by,
  };
}

function mapItem(row: ItemRow): GrowthOutreachItem {
  return {
    id: row.id,
    runId: row.run_id,
    leadId: row.lead_id,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    companyName: row.company_name,
    profileUrl: row.profile_url,
    subjectLine: row.subject_line,
    bodyText: row.body_text,
    status: row.status,
    errorMessage: row.error_message,
    sentAt: row.sent_at,
    usedAi: row.used_ai,
    createdAt: row.created_at,
    responseStatus: parseResponseStatus(row.response_status),
    responseMarkedAt: row.response_marked_at,
    responseNotes: row.response_notes,
  };
}

function parseResponseStatus(value: string | null | undefined): OutreachResponseStatus {
  const v = value?.trim() as OutreachResponseStatus | undefined;
  if (v && outreachResponseStatuses.includes(v)) return v;
  return "unknown";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Neon HTTP driver rejects some backslash sequences in JSON query payloads. */
function neonSafeText(text: string | null | undefined): string {
  if (!text) return "";
  return text.replace(/\\/g, "/").replace(/\u0000/g, "");
}

function textToHtmlParagraphs(text: string): string {
  return text
    .trim()
    .split(/\n\n+/)
    .map((p) => `<p style="margin:0 0 12px;font-size:14px;line-height:22px;">${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export async function listOutreachRuns(limit = 10): Promise<GrowthOutreachRun[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<RunRow>(
    await sql`
      SELECT id, status, started_at, completed_at, totals, created_by
      FROM growth_outreach_runs
      ORDER BY started_at DESC
      LIMIT ${limit}
    `,
  );
  return rows.map(mapRun);
}

export async function getOutreachRun(runId: string): Promise<{
  run: GrowthOutreachRun;
  items: GrowthOutreachItem[];
} | null> {
  await ready();
  const sql = getSql();
  const runRows = asRows<RunRow>(
    await sql`
      SELECT id, status, started_at, completed_at, totals, created_by
      FROM growth_outreach_runs
      WHERE id = ${runId}::uuid
      LIMIT 1
    `,
  );
  const runRow = runRows[0];
  if (!runRow) return null;
  const itemRows = asRows<ItemRow>(
    await sql`
      SELECT *
      FROM growth_outreach_items
      WHERE run_id = ${runId}::uuid
      ORDER BY created_at ASC
    `,
  );
  return { run: mapRun(runRow), items: itemRows.map(mapItem) };
}

export async function runOutreachCampaign(
  options: RunOutreachOptions = {},
): Promise<{ run: GrowthOutreachRun; items: GrowthOutreachItem[] }> {
  await ready();
  const sql = getSql();
  const limit = Math.min(500, Math.max(1, options.limit ?? 200));
  const offset = Math.max(0, options.offset ?? 0);
  const sendMode =
    options.delivery ?? outreachSendMode(process.env.GROWTH_OUTREACH_SEND, options.send);
  const config = await getIcpConfig();

  const runId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  await sql`
    INSERT INTO growth_outreach_runs (id, status, started_at, totals, created_by)
    VALUES (
      ${runId}::uuid,
      'running',
      ${startedAt}::timestamptz,
      ${JSON.stringify({
        processed: 0,
        sent: 0,
        no_email: 0,
        invalid_email: 0,
        failed: 0,
        used_ai: 0,
      })}::jsonb,
      ${options.createdBy ?? null}
    )
  `;

  const leadSource = options.leadSource?.trim() || null;
  const skipDrafted = options.onlyUndrafted === true;
  const scopedLeadIds =
    options.leadIds?.map((id) => id.trim()).filter(Boolean) ?? [];

  const leadRows = asRows<LeadOutreachRow>(
    scopedLeadIds.length > 0
      ? await sql`
          SELECT
            l.id,
            l.full_name,
            l.role_title,
            l.company_name,
            l.profile_url,
            l.email,
            l.platform,
            l.composite_score,
            l.score_reasons,
            l.profile_summary,
            s.body_text,
            s.context_summary,
            p.email AS crm_email,
            l.lead_source
          FROM growth_leads l
          LEFT JOIN growth_signals s ON s.id = l.signal_id
          LEFT JOIN crm_people p ON p.growth_lead_id = l.id
          WHERE l.id = ANY(${scopedLeadIds}::uuid[])
            AND (
              (l.email IS NOT NULL AND trim(l.email) <> '')
              OR (p.email IS NOT NULL AND trim(p.email) <> '')
            )
          AND NOT EXISTS (
            SELECT 1 FROM growth_outreach_items oi
            WHERE oi.lead_id = l.id AND oi.status = 'sent'
          )
          ORDER BY l.composite_score DESC
          LIMIT ${limit}
        `
      : leadSource
      ? await sql`
          SELECT
            l.id,
            l.full_name,
            l.role_title,
            l.company_name,
            l.profile_url,
            l.email,
            l.platform,
            l.composite_score,
            l.score_reasons,
            l.profile_summary,
            s.body_text,
            s.context_summary,
            p.email AS crm_email,
            l.lead_source
          FROM growth_leads l
          LEFT JOIN growth_signals s ON s.id = l.signal_id
          LEFT JOIN crm_people p ON p.growth_lead_id = l.id
          WHERE l.lead_source = ${leadSource}
            AND l.pipeline_status IN ('new', 'reviewed')
            AND l.email IS NOT NULL
            AND trim(l.email) <> ''
            AND NOT EXISTS (
              SELECT 1 FROM growth_outreach_items oi
              WHERE oi.lead_id = l.id AND oi.status = 'sent'
            )
            AND (
              NOT ${skipDrafted}::boolean
              OR NOT EXISTS (
                SELECT 1 FROM growth_outreach_items prior
                WHERE prior.lead_id = l.id
              )
            )
          ORDER BY l.created_at DESC
          OFFSET ${offset}
          LIMIT ${limit}
        `
      : await sql`
          SELECT
            l.id,
            l.full_name,
            l.role_title,
            l.company_name,
            l.profile_url,
            l.email,
            l.platform,
            l.composite_score,
            l.score_reasons,
            l.profile_summary,
            s.body_text,
            s.context_summary,
            p.email AS crm_email,
            l.lead_source
          FROM growth_leads l
          LEFT JOIN growth_signals s ON s.id = l.signal_id
          LEFT JOIN crm_people p ON p.growth_lead_id = l.id
          WHERE l.pipeline_status IN ('new', 'reviewed')
            AND (
              (l.email IS NOT NULL AND trim(l.email) <> '')
              OR (p.email IS NOT NULL AND trim(p.email) <> '')
            )
          AND NOT EXISTS (
            SELECT 1 FROM growth_outreach_items oi
            WHERE oi.lead_id = l.id AND oi.status = 'sent'
          )
          AND (
            NOT ${skipDrafted}::boolean
            OR NOT EXISTS (
              SELECT 1 FROM growth_outreach_items prior
              WHERE prior.lead_id = l.id
            )
          )
          ORDER BY
            CASE WHEN ${skipDrafted}::boolean THEN l.created_at END DESC NULLS LAST,
            l.composite_score DESC,
            l.created_at DESC
          OFFSET ${offset}
          LIMIT ${limit}
        `,
  );

  const totals: OutreachTotals = {
    processed: 0,
    sent: 0,
    no_email: 0,
    invalid_email: 0,
    failed: 0,
    used_ai: 0,
  };
  const items: GrowthOutreachItem[] = [];

  for (const lead of leadRows) {
    totals.processed += 1;
    const itemId = crypto.randomUUID();
    const recipientEmail = (lead.email?.trim() || lead.crm_email?.trim() || "") || null;
    const platform = (lead.platform ?? "linkedin") as GrowthPlatform;

    let subjectLine = "";
    let bodyText = "";
    let usedAi = false;
    let status = "draft_ready";
    let errorMessage: string | null = null;
    let sentAt: string | null = null;

    try {
      if (!recipientEmail) {
        status = "no_email";
        totals.no_email += 1;
      } else {
        const deliverable = await validateRecipientEmail(recipientEmail);
        if (!deliverable.ok) {
          status = "invalid_email";
          errorMessage = deliverable.reason ?? "Invalid email";
          totals.invalid_email += 1;
        }
      }

      if (status !== "no_email" && status !== "invalid_email") {
        const scoreReasons = parseReasons(lead.score_reasons);
        const skipScore =
          lead.lead_source === "firecrawl" ||
          lead.lead_source === "serp_prospect" ||
          process.env.GROWTH_OUTREACH_SKIP_SCORE === "1";
        const fit = assessOutreachLeadFit({
          compositeScore: lead.composite_score,
          scoreReasons,
          companyName: lead.company_name,
          bodyText: lead.body_text,
          roleTitle: lead.role_title,
          email: recipientEmail,
          skipScoreThreshold: skipScore,
        });

        if (!fit.ok && sendMode === "approval") {
          status = "low_fit";
          errorMessage = formatMarcFitBlock(fit);
        } else {
        const voice = chooseOutreachVoice({
          companyName: lead.company_name,
          authorName: lead.full_name,
          bodyText: lead.body_text,
          contextSummary: lead.context_summary,
        });
        const draft = await buildPersonalizedEmailDraft({
          platform,
          authorName: outreachAddressee(lead.full_name, lead.company_name),
          roleTitle: lead.role_title,
          companyName: lead.company_name,
          bodyText: lead.body_text ?? lead.role_title ?? "",
          contextSummary: lead.context_summary,
          profileSummary: lead.profile_summary,
          compositeScore: lead.composite_score,
          scoreReasons,
          config,
          voice,
          skipScoreThreshold: skipScore,
        });
        subjectLine = draft.subject;
        bodyText = draft.body;
        usedAi = draft.usedAi;
        if (draft.usedAi) totals.used_ai += 1;

        if (sendMode === "dry") {
          status = "dry_run";
        } else if (sendMode === "approval") {
          status = "awaiting_approval";
        } else {
          const send = await trySendGrowthOutreachEmail({
            recipientEmail: recipientEmail!,
            recipientName: lead.full_name,
            subjectLine,
            bodyText,
            excludeItemId: itemId,
          });
          if (send.outcome === "sent") {
            status = "sent";
            sentAt = new Date().toISOString();
            totals.sent += 1;
            await sql`
              UPDATE growth_leads
              SET pipeline_status = 'outreach', updated_at = NOW()
              WHERE id = ${lead.id}::uuid
            `;
          } else if (send.outcome === "duplicate_skipped") {
            status = "duplicate_skipped";
            errorMessage = "Same recipient, subject, and body already sent recently";
          } else if (send.outcome === "invalid_email") {
            status = "invalid_email";
            errorMessage = send.reason;
            totals.invalid_email += 1;
          } else if (send.outcome === "smtp_dev_log") {
            status = "smtp_dev_log";
            totals.no_email += 1;
            errorMessage = "SMTP not configured — draft logged in dev console only";
          } else {
            status = "failed";
            totals.failed += 1;
            errorMessage = send.message;
          }
        }
        }
      }
    } catch (error) {
      status = "failed";
      totals.failed += 1;
      errorMessage = error instanceof Error ? error.message : "Outreach failed";
    }

    const now = new Date().toISOString();
    const itemValues = [
      itemId,
      runId,
      lead.id,
      neonSafeText(lead.full_name),
      recipientEmail ? neonSafeText(recipientEmail) : null,
      neonSafeText(lead.company_name),
      neonSafeText(lead.profile_url),
      neonSafeText(subjectLine || "(no subject)"),
      neonSafeText(bodyText || ""),
      status,
      errorMessage ? neonSafeText(errorMessage) : null,
      sentAt,
      usedAi,
      now,
    ];
    try {
      await sql.query(
        `INSERT INTO growth_outreach_items (
          id, run_id, lead_id, recipient_name, recipient_email, company_name,
          profile_url, subject_line, body_text, status, error_message, sent_at,
          used_ai, created_at
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10, $11, $12::timestamptz, $13, $14::timestamptz
        )`,
        itemValues,
      );
    } catch {
      itemValues[8] = neonSafeText((bodyText || "").slice(0, 1200));
      itemValues[9] = status === "failed" ? status : "stored_truncated";
      itemValues[10] = "Body sanitized for database storage";
      await sql.query(
        `INSERT INTO growth_outreach_items (
          id, run_id, lead_id, recipient_name, recipient_email, company_name,
          profile_url, subject_line, body_text, status, error_message, sent_at,
          used_ai, created_at
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10, $11, $12::timestamptz, $13, $14::timestamptz
        )`,
        itemValues,
      );
    }
    items.push(
      mapItem({
        id: itemId,
        run_id: runId,
        lead_id: lead.id,
        recipient_name: lead.full_name,
        recipient_email: recipientEmail,
        company_name: lead.company_name,
        profile_url: lead.profile_url,
        subject_line: subjectLine || "(no subject)",
        body_text: bodyText,
        status,
        error_message: errorMessage,
        sent_at: sentAt,
        used_ai: usedAi,
        created_at: now,
        response_status: "unknown",
        response_marked_at: null,
        response_notes: null,
      }),
    );

    if (sendMode === "immediate") {
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  const awaiting = items.filter((item) => item.status === "awaiting_approval");
  let runStatus = "completed";
  if (awaiting.length > 0) {
    runStatus = "awaiting_approval";
    const preview = awaiting
      .slice(0, 8)
      .map(
        (item) =>
          `${item.recipientName ?? "Contact"} <${item.recipientEmail ?? ""}> — ${item.subjectLine}`,
      )
      .join("\n");
    const extra = awaiting.length > 8 ? `\n…and ${awaiting.length - 8} more` : "";
    try {
      await requestOperatorApproval({
        kind: "outreach_send",
        resourceKey: runId,
        title: `Send ${awaiting.length} outreach email${awaiting.length === 1 ? "" : "s"}`,
        summary: `These drafts are ready. Approving sends them from the company address.\n\n${preview}${extra}`,
        payload: { runId },
      });
    } catch (error) {
      console.error("[outreach] approval request failed", error);
    }
  }

  const completedAt = new Date().toISOString();
  await sql`
    UPDATE growth_outreach_runs
    SET status = ${runStatus}, completed_at = ${completedAt}::timestamptz, totals = ${JSON.stringify(totals)}::jsonb
    WHERE id = ${runId}::uuid
  `;

  const run = mapRun({
    id: runId,
    status: runStatus,
    started_at: startedAt,
    completed_at: completedAt,
    totals,
    created_by: options.createdBy ?? null,
  });

  if (options.writeExportFiles) {
    const exportsDir = path.join(process.cwd(), "exports");
    fs.mkdirSync(exportsDir, { recursive: true });
    const stamp = completedAt.slice(0, 10);
    fs.writeFileSync(
      path.join(exportsDir, `growth-outreach-report-${stamp}.md`),
      formatOutreachMarkdown(run, items),
    );
    fs.writeFileSync(
      path.join(exportsDir, `growth-outreach-report-${stamp}.csv`),
      formatOutreachCsv(run, items),
    );
  }

  return { run, items };
}

async function releaseStuckOutreachSendsForRun(runId: string): Promise<number> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      UPDATE growth_outreach_items
      SET
        status = 'awaiting_approval',
        error_message = 'Prior send timed out — safe to approve again'
      WHERE run_id = ${runId}::uuid
        AND status = 'sending'
        AND created_at < NOW() - INTERVAL '15 minutes'
      RETURNING id
    `,
  );
  return rows.length;
}

async function claimOutreachItemForSend(itemId: string): Promise<ItemRow | null> {
  await ready();
  const sql = getSql();
  const rows = asRows<ItemRow>(
    await sql`
      UPDATE growth_outreach_items
      SET status = 'sending', error_message = NULL
      WHERE id = ${itemId}::uuid AND status = 'awaiting_approval'
      RETURNING *
    `,
  );
  return rows[0] ?? null;
}

export async function sendAwaitingOutreach(runId: string): Promise<{
  sent: number;
  failed: number;
  logged: number;
  skippedDuplicate: number;
}> {
  await ready();
  const sql = getSql();
  await releaseStuckOutreachSendsForRun(runId);
  const itemRows = asRows<ItemRow>(
    await sql`
      SELECT *
      FROM growth_outreach_items
      WHERE run_id = ${runId}::uuid AND status = 'awaiting_approval'
      ORDER BY created_at ASC
    `,
  );
  if (itemRows.length === 0) {
    throw new Error("No outreach drafts are waiting for approval");
  }

  let sent = 0;
  let failed = 0;
  let logged = 0;
  let skippedDuplicate = 0;

  for (const row of itemRows) {
    const claimed = await claimOutreachItemForSend(row.id);
    if (!claimed) continue;

    const recipientEmail = claimed.recipient_email?.trim();
    if (!recipientEmail) {
      failed += 1;
      await sql`
        UPDATE growth_outreach_items
        SET status = 'failed', error_message = 'Missing recipient email'
        WHERE id = ${claimed.id}::uuid
      `;
      continue;
    }

    const bodyText = claimed.body_text;
    const subjectLine = claimed.subject_line;
    const send = await trySendGrowthOutreachEmail({
      recipientEmail,
      recipientName: claimed.recipient_name,
      subjectLine,
      bodyText,
      excludeItemId: claimed.id,
    });

    if (send.outcome === "sent") {
      sent += 1;
      const parentId = followUpParentId(claimed.response_notes);
      const followNote = parentId
        ? `${FOLLOW_UP_NOTE} ${new Date().toISOString().slice(0, 10)}`
        : null;
      await sql`
        UPDATE growth_outreach_items
        SET
          status = 'sent',
          sent_at = NOW(),
          error_message = NULL,
          response_notes = COALESCE(${followNote}, response_notes)
        WHERE id = ${claimed.id}::uuid
      `;
      if (parentId && followNote) {
        await sql`
          UPDATE growth_outreach_items
          SET
            response_status = 'no_reply',
            response_marked_at = NOW(),
            response_notes = ${followNote}
          WHERE id = ${parentId}::uuid
        `;
      }
      if (claimed.lead_id) {
        await sql`
          UPDATE growth_leads
          SET pipeline_status = 'outreach', updated_at = NOW()
          WHERE id = ${claimed.lead_id}::uuid
        `;
      }
    } else if (send.outcome === "duplicate_skipped") {
      skippedDuplicate += 1;
      await sql`
        UPDATE growth_outreach_items
        SET
          status = 'duplicate_skipped',
          error_message = 'Same recipient, subject, and body already sent recently'
        WHERE id = ${claimed.id}::uuid
      `;
    } else if (send.outcome === "invalid_email") {
      failed += 1;
      await sql`
        UPDATE growth_outreach_items
        SET status = 'invalid_email', error_message = ${send.reason}
        WHERE id = ${claimed.id}::uuid
      `;
    } else if (send.outcome === "smtp_dev_log") {
      logged += 1;
      await sql`
        UPDATE growth_outreach_items
        SET status = 'smtp_dev_log', error_message = 'SMTP not configured — draft logged in dev console only'
        WHERE id = ${claimed.id}::uuid
      `;
    } else {
      failed += 1;
      await sql`
        UPDATE growth_outreach_items
        SET status = 'failed', error_message = ${send.message}
        WHERE id = ${claimed.id}::uuid
      `;
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  const runRows = asRows<RunRow>(
    await sql`
      SELECT id, status, started_at, completed_at, totals, created_by
      FROM growth_outreach_runs
      WHERE id = ${runId}::uuid
      LIMIT 1
    `,
  );
  const totals = runRows[0]?.totals ?? {
    processed: itemRows.length,
    sent: 0,
    no_email: 0,
    invalid_email: 0,
    failed: 0,
    used_ai: 0,
  };
  totals.sent = (totals.sent ?? 0) + sent;
  totals.failed = (totals.failed ?? 0) + failed;
  await sql`
    UPDATE growth_outreach_runs
    SET status = 'completed', completed_at = NOW(), totals = ${JSON.stringify(totals)}::jsonb
    WHERE id = ${runId}::uuid
  `;

  if (failed > 0 && sent === 0 && logged === 0 && skippedDuplicate === 0) {
    throw new Error(`Outreach send failed for ${failed} recipient${failed === 1 ? "" : "s"}`);
  }

  return { sent, failed, logged, skippedDuplicate };
}

const FOLLOW_UP_NOTE = "follow-up sent";
const FOLLOW_UP_OF = "follow-up of ";

export function followUpParentId(notes: string | null | undefined): string | null {
  if (!notes?.startsWith(FOLLOW_UP_OF)) return null;
  const id = notes.slice(FOLLOW_UP_OF.length).trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

export function followUpAfterDays(): number {
  const parsed = Number.parseInt(process.env.OPS_FOLLOW_UP_DAYS ?? "4", 10);
  if (!Number.isFinite(parsed)) return 4;
  return Math.min(30, Math.max(1, parsed));
}

export async function listFollowUpsDue(limit = 8): Promise<
  Array<{
    id: string;
    leadId: string | null;
    name: string | null;
    email: string | null;
    company: string | null;
    profileUrl: string | null;
    subject: string;
    sentAt: string | null;
  }>
> {
  await ready();
  const sql = getSql();
  const rows = asRows<ItemRow>(
    await sql.query(
      `SELECT *
       FROM growth_outreach_items
       WHERE status = 'sent'
         AND sent_at IS NOT NULL
         AND sent_at < NOW() - make_interval(days => $1::int)
         AND response_status IN ('unknown', 'no_reply')
         AND (response_notes IS NULL OR response_notes NOT LIKE 'follow-up sent%')
         AND NOT EXISTS (
           SELECT 1 FROM growth_outreach_items bump
           WHERE bump.response_notes = 'follow-up of ' || growth_outreach_items.id::text
             AND bump.status IN ('awaiting_approval', 'held', 'sent')
         )
       ORDER BY sent_at ASC
       LIMIT $2`,
      [followUpAfterDays(), Math.min(20, Math.max(1, limit))],
    ),
  );
  return rows.map((row) => ({
    id: row.id,
    leadId: row.lead_id,
    name: row.recipient_name,
    email: row.recipient_email,
    company: row.company_name,
    profileUrl: row.profile_url,
    subject: row.subject_line,
    sentAt: row.sent_at,
  }));
}

/** Count-only twin of listFollowUpsDue for dashboards; capped at the list's
 * max (20) so overview numbers match what the capped list reported. */
export async function countFollowUpsDue(): Promise<number> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ count: number }>(
    await sql.query(
      `SELECT LEAST(COUNT(*), 20)::int AS count
       FROM growth_outreach_items
       WHERE status = 'sent'
         AND sent_at IS NOT NULL
         AND sent_at < NOW() - make_interval(days => $1::int)
         AND response_status IN ('unknown', 'no_reply')
         AND (response_notes IS NULL OR response_notes NOT LIKE 'follow-up sent%')
         AND NOT EXISTS (
           SELECT 1 FROM growth_outreach_items bump
           WHERE bump.response_notes = 'follow-up of ' || growth_outreach_items.id::text
             AND bump.status IN ('awaiting_approval', 'held', 'sent')
         )`,
      [followUpAfterDays()],
    ),
  );
  return rows[0]?.count ?? 0;
}

export function followUpCopy(name: string | null, subject: string): {
  subject: string;
  body: string;
} {
  const first = (name ?? "").trim().split(/\s+/)[0] || "there";
  const topic = subject.replace(/^re:\s*/i, "").trim() || "my last note";
  return {
    subject: `Re: ${topic}`,
    body: `Hi ${first},\n\nWanted to bump this in case it got buried. Happy to drop it if the timing is off.\n`,
  };
}

export async function queueDueFollowUps(limit = 8): Promise<{
  queued: number;
  runId: string | null;
}> {
  await ready();
  const due = await listFollowUpsDue(limit);
  if (due.length === 0) return { queued: 0, runId: null };

  const sql = getSql();
  const readyToDraft: typeof due = [];
  for (const item of due) {
    const email = item.email?.trim();
    if (!email) continue;
    const deliverable = await validateRecipientEmail(email);
    if (!deliverable.ok) {
      await sql`
        UPDATE growth_outreach_items
        SET response_notes = ${`follow-up skipped: ${deliverable.reason ?? "invalid email"}`}
        WHERE id = ${item.id}::uuid
      `;
      continue;
    }
    readyToDraft.push(item);
  }
  if (readyToDraft.length === 0) return { queued: 0, runId: null };

  const runId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  await sql`
    INSERT INTO growth_outreach_runs (id, status, started_at, totals, created_by)
    VALUES (
      ${runId}::uuid,
      'awaiting_approval',
      ${startedAt}::timestamptz,
      ${JSON.stringify({
        processed: readyToDraft.length,
        sent: 0,
        no_email: 0,
        invalid_email: 0,
        failed: 0,
        used_ai: 0,
      })}::jsonb,
      'marc'
    )
  `;

  for (const item of readyToDraft) {
    const copy = followUpCopy(item.name, item.subject);
    const now = new Date().toISOString();
    await sql.query(
      `INSERT INTO growth_outreach_items (
        id, run_id, lead_id, recipient_name, recipient_email, company_name,
        profile_url, subject_line, body_text, status, error_message, sent_at,
        used_ai, created_at, response_notes
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, 'awaiting_approval',
        NULL, NULL, false, $10::timestamptz, $11
      )`,
      [
        crypto.randomUUID(),
        runId,
        item.leadId,
        item.name,
        item.email,
        item.company,
        item.profileUrl,
        copy.subject,
        copy.body,
        now,
        `${FOLLOW_UP_OF}${item.id}`,
      ],
    );
  }

  const preview = readyToDraft
    .slice(0, 8)
    .map((item) => {
      const copy = followUpCopy(item.name, item.subject);
      const who = item.company?.trim() || item.name?.trim() || "Someone";
      return `${who} — ${copy.subject}`;
    })
    .join("\n");
  try {
    await requestOperatorApproval({
      kind: "outreach_send",
      resourceKey: runId,
      title: `Follow up with ${readyToDraft.length} ${readyToDraft.length === 1 ? "person" : "people"}`,
      summary: `Short bumps for people who have not replied. Approving sends only these.\n\n${preview}`,
      payload: { runId },
    });
  } catch (error) {
    console.error("[outreach] follow-up approval request failed", error);
  }

  return { queued: readyToDraft.length, runId };
}

export async function sendDueFollowUps(limit = 8): Promise<{
  sent: number;
  failed: number;
  logged: number;
  skippedDuplicate: number;
}> {
  await ready();
  const due = await listFollowUpsDue(limit);
  if (due.length === 0) {
    return { sent: 0, failed: 0, logged: 0, skippedDuplicate: 0 };
  }
  const sql = getSql();
  let sent = 0;
  let failed = 0;
  let logged = 0;
  let skippedDuplicate = 0;

  for (const item of due) {
    const email = item.email?.trim();
    if (!email) {
      failed += 1;
      continue;
    }
    const copy = followUpCopy(item.name, item.subject);
    const send = await trySendGrowthOutreachEmail({
      recipientEmail: email,
      recipientName: item.name,
      subjectLine: copy.subject,
      bodyText: copy.body,
    });
    if (send.outcome === "duplicate_skipped") {
      skippedDuplicate += 1;
      await sql`
        UPDATE growth_outreach_items
        SET response_notes = ${`follow-up skipped: duplicate send (${new Date().toISOString().slice(0, 10)})`}
        WHERE id = ${item.id}::uuid
      `;
      continue;
    }
    if (send.outcome === "invalid_email") {
      failed += 1;
      await sql`
        UPDATE growth_outreach_items
        SET response_notes = ${`follow-up skipped: ${send.reason}`}
        WHERE id = ${item.id}::uuid
      `;
      continue;
    }
    if (send.outcome === "smtp_dev_log") {
      logged += 1;
      continue;
    }
    if (send.outcome === "failed") {
      failed += 1;
      continue;
    }
    sent += 1;
    const note = `${FOLLOW_UP_NOTE} ${new Date().toISOString().slice(0, 10)}`;
    await sql`
      UPDATE growth_outreach_items
      SET
        response_status = 'no_reply',
        response_marked_at = NOW(),
        response_notes = ${note}
      WHERE id = ${item.id}::uuid
    `;
    await new Promise((r) => setTimeout(r, 250));
  }

  return { sent, failed, logged, skippedDuplicate };
}

export async function updateOutreachDraft(
  itemId: string,
  input: { subjectLine: string; bodyText: string },
): Promise<GrowthOutreachItem | null> {
  await ready();
  const subjectLine = input.subjectLine.trim().slice(0, 200);
  const bodyText = input.bodyText.trim();
  if (!subjectLine || !bodyText) {
    throw new Error("Subject and body are required");
  }
  const sql = getSql();
  const rows = asRows<ItemRow>(
    await sql`
      UPDATE growth_outreach_items
      SET subject_line = ${subjectLine}, body_text = ${bodyText}
      WHERE id = ${itemId}::uuid AND status = 'awaiting_approval'
      RETURNING *
    `,
  );
  const row = rows[0];
  return row ? mapItem(row) : null;
}

export async function holdOutreachDraft(itemId: string): Promise<GrowthOutreachItem | null> {
  await ready();
  const sql = getSql();
  const rows = asRows<ItemRow>(
    await sql`
      UPDATE growth_outreach_items
      SET status = 'held', error_message = 'Left out of this send'
      WHERE id = ${itemId}::uuid AND status = 'awaiting_approval'
      RETURNING *
    `,
  );
  const row = rows[0];
  return row ? mapItem(row) : null;
}

export async function holdAwaitingOutreach(runId: string): Promise<number> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      UPDATE growth_outreach_items
      SET status = 'held', error_message = 'Declined before send'
      WHERE run_id = ${runId}::uuid AND status = 'awaiting_approval'
      RETURNING id
    `,
  );
  if (rows.length > 0) {
    await sql`
      UPDATE growth_outreach_runs
      SET status = 'declined', completed_at = NOW()
      WHERE id = ${runId}::uuid
    `;
  }
  return rows.length;
}

export async function restoreOutreachDraft(itemId: string): Promise<GrowthOutreachItem | null> {
  await ready();
  const sql = getSql();
  const rows = asRows<ItemRow>(
    await sql`
      UPDATE growth_outreach_items
      SET status = 'awaiting_approval', error_message = NULL
      WHERE id = ${itemId}::uuid AND status = 'held'
      RETURNING *
    `,
  );
  const row = rows[0];
  return row ? mapItem(row) : null;
}

export async function updateOutreachItemResponse(
  itemId: string,
  input: { responseStatus: OutreachResponseStatus; responseNotes?: string | null },
): Promise<GrowthOutreachItem | null> {
  await ready();
  if (!outreachResponseStatuses.includes(input.responseStatus)) {
    throw new Error("Invalid response status");
  }
  const sql = getSql();
  const notes = input.responseNotes?.trim() || null;
  const markedAt =
    input.responseStatus === "unknown" ? null : new Date().toISOString();
  const rows = asRows<ItemRow>(
    await sql`
      UPDATE growth_outreach_items
      SET
        response_status = ${input.responseStatus},
        response_marked_at = ${markedAt}::timestamptz,
        response_notes = ${notes}
      WHERE id = ${itemId}::uuid
      RETURNING *
    `,
  );
  const row = rows[0];
  return row ? mapItem(row) : null;
}
