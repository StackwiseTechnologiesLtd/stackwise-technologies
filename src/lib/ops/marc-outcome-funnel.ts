import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type MarcOutcomeFunnel = {
  windowDays: number;
  drafted: number;
  queued: number;
  lowFit: number;
  approvedSends: number;
  sent: number;
  replied: number;
  bookedDeals: number;
};

export async function loadMarcOutcomeFunnel(windowDays = 30): Promise<MarcOutcomeFunnel | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();
  const days = Math.min(90, Math.max(7, windowDays));
  const rows = asRows<{
    drafted: number;
    queued: number;
    low_fit: number;
    approved_sends: number;
    sent: number;
    replied: number;
    booked: number;
  }>(
    await sql`
      WITH window AS (
        SELECT NOW() - (${days}::int || ' days')::interval AS start_at
      )
      SELECT
        (SELECT COUNT(*)::int FROM growth_outreach_items o, window w
          WHERE o.created_at >= w.start_at
            AND o.status NOT IN ('no_email', 'invalid_email', 'failed')) AS drafted,
        (SELECT COUNT(*)::int FROM growth_outreach_items o, window w
          WHERE o.created_at >= w.start_at AND o.status = 'awaiting_approval') AS queued,
        (SELECT COUNT(*)::int FROM growth_outreach_items o, window w
          WHERE o.created_at >= w.start_at AND o.status = 'low_fit') AS low_fit,
        (SELECT COUNT(*)::int FROM agency_approvals a, window w
          WHERE a.kind = 'outreach_send' AND a.status = 'approved'
            AND a.decided_at >= w.start_at) AS approved_sends,
        (SELECT COUNT(*)::int FROM growth_outreach_items o, window w
          WHERE o.sent_at >= w.start_at AND o.status = 'sent') AS sent,
        (SELECT COUNT(*)::int FROM growth_outreach_items o, window w
          WHERE o.response_status = 'replied'
            AND o.response_marked_at >= w.start_at) AS replied,
        (SELECT COUNT(*)::int FROM crm_opportunities c, window w
          WHERE c.stage = 'booked' AND c.updated_at >= w.start_at) AS booked
    `,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    windowDays: days,
    drafted: row.drafted,
    queued: row.queued,
    lowFit: row.low_fit,
    approvedSends: row.approved_sends,
    sent: row.sent,
    replied: row.replied,
    bookedDeals: row.booked,
  };
}

export function formatMarcOutcomeFunnel(funnel: MarcOutcomeFunnel): string {
  const replyRate =
    funnel.sent > 0 ? `${Math.round((funnel.replied / funnel.sent) * 100)}%` : "n/a";
  const lines = [
    `*Outreach funnel (last ${funnel.windowDays} days)*`,
    `Drafted ${funnel.drafted} · waiting approval ${funnel.queued} · skipped low-fit ${funnel.lowFit}`,
    `Approved batches ${funnel.approvedSends} · sent ${funnel.sent} · replies ${funnel.replied} (${replyRate} of sent)`,
    `CRM moved to booked ${funnel.bookedDeals}`,
  ];
  if (funnel.sent > 0 && funnel.replied === 0) {
    lines.push("No replies logged yet — mark responses in Growth outreach or tighten fit.");
  }
  return lines.join("\n");
}