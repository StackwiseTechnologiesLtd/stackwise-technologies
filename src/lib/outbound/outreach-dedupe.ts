import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

/** Same recipient + subject + body already sent (approval double-click / retry). */
export async function hasDuplicateOutreachEmailSent(input: {
  recipientEmail: string;
  subjectLine: string;
  bodyText: string;
  withinDays?: number;
  excludeItemId?: string;
}): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  await ensureSchema();
  const sql = getSql();
  const email = input.recipientEmail.trim().toLowerCase();
  const subject = input.subjectLine.trim();
  const body = input.bodyText.trim();
  const days = Math.min(Math.max(input.withinDays ?? 14, 1), 90);
  const exclude = input.excludeItemId ?? null;

  const rows = asRows<{ id: string }>(
    await sql`
      SELECT id FROM growth_outreach_items
      WHERE status = 'sent'
        AND lower(trim(recipient_email)) = ${email}
        AND subject_line = ${subject}
        AND body_text = ${body}
        AND sent_at >= NOW() - (${days}::int * INTERVAL '1 day')
        AND (${exclude}::uuid IS NULL OR id <> ${exclude}::uuid)
      LIMIT 1
    `,
  );
  return rows.length > 0;
}