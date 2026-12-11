import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { getCompanyPulse } from "@/lib/ops/company-pulse";

export type DailyStandup = {
  leads: number;
  drafted: number;
  sent: number;
  followUps: number;
  replies: number;
  approved: number;
  waiting: number;
};

export function zonedDayStart(now: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    pick("year"),
    pick("month") - 1,
    pick("day"),
    pick("hour"),
    pick("minute"),
    pick("second"),
  );
  const offset = asUtc - now.getTime();
  return new Date(Date.UTC(pick("year"), pick("month") - 1, pick("day"), 0, 0, 0) - offset);
}

export function formatDailyStandup(counts: DailyStandup): string {
  const lines = [
    "Standup",
    `• ${counts.leads} new lead${counts.leads === 1 ? "" : "s"}`,
    `• ${counts.drafted} outreach draft${counts.drafted === 1 ? "" : "s"}`,
    `• ${counts.sent} email${counts.sent === 1 ? "" : "s"} sent`,
    `• ${counts.followUps} follow-up${counts.followUps === 1 ? "" : "s"}`,
    `• ${counts.replies} repl${counts.replies === 1 ? "y" : "ies"}`,
  ];
  if (counts.approved > 0) lines.push(`• ${counts.approved} send${counts.approved === 1 ? "" : "s"} you approved`);
  if (counts.waiting > 0) {
    lines.push(
      `${counts.waiting} send${counts.waiting === 1 ? " is" : "s are"} still waiting on a yes.`,
    );
  } else {
    lines.push("Nothing is waiting on you.");
  }
  return lines.join("\n");
}

export async function buildDailyStandup(now = new Date()): Promise<string> {
  if (!isDatabaseConfigured()) {
    return "I can't see the database, so I don't have a standup.";
  }
  await ensureSchema();
  const sql = getSql();
  const start = zonedDayStart(now, process.env.TIMEZONE || "Africa/Nairobi").toISOString();
  const rows = asRows<DailyStandup & { followups?: number }>(
    await sql`
      SELECT
        (SELECT COUNT(*)::int FROM growth_leads WHERE created_at >= ${start}::timestamptz) AS leads,
        (SELECT COUNT(*)::int FROM growth_outreach_items WHERE created_at >= ${start}::timestamptz AND status IN ('awaiting_approval', 'dry_run', 'draft_ready')) AS drafted,
        (SELECT COUNT(*)::int FROM growth_outreach_items WHERE sent_at >= ${start}::timestamptz AND status = 'sent') AS sent,
        (SELECT COUNT(*)::int FROM growth_outreach_items WHERE response_marked_at >= ${start}::timestamptz AND response_notes LIKE 'follow-up sent%') AS "followUps",
        (SELECT COUNT(*)::int FROM growth_outreach_items WHERE response_marked_at >= ${start}::timestamptz AND response_status = 'replied') AS replies,
        (SELECT COUNT(*)::int FROM agency_approvals WHERE decided_at >= ${start}::timestamptz AND status = 'approved') AS approved,
        (SELECT COUNT(*)::int FROM agency_approvals WHERE status = 'pending' AND expires_at > NOW()) AS waiting
    `,
  );
  const row = rows[0];
  const counts = {
    leads: Number(row?.leads ?? 0),
    drafted: Number(row?.drafted ?? 0),
    sent: Number(row?.sent ?? 0),
    followUps: Number(row?.followUps ?? row?.followups ?? 0),
    replies: Number(row?.replies ?? 0),
    approved: Number(row?.approved ?? 0),
    waiting: Number(row?.waiting ?? 0),
  };
  const standup = formatDailyStandup(counts);
  const pulse = await getCompanyPulse();
  if (!pulse?.headline) return standup;
  return `${standup}\n\nNow: ${pulse.headline}`;
}
