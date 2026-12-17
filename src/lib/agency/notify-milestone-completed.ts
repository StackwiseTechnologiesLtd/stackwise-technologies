import { getAgencyProjectDetail } from "@/lib/agency/projects";
import { issueDeliveryPortalProjectAccessCode } from "@/lib/agency/delivery-portal-otp";
import { listActiveDeliveryPortalInviteEmails } from "@/lib/agency/portal-invites";
import { sendEmail } from "@/lib/emails/sendEmail";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

const VERSION = "0.0.1";

export async function notifyClientsMilestoneCompleted(params: {
  projectId: string;
  milestoneTitle: string;
  siteOrigin: string;
}): Promise<{ sent: number; skipped: number }> {
  const detail = await getAgencyProjectDetail(params.projectId);
  if (!detail) return { sent: 0, skipped: 0 };

  const emails = await listActiveDeliveryPortalInviteEmails(params.projectId);
  if (emails.length === 0) return { sent: 0, skipped: 0 };

  const base = params.siteOrigin.replace(/\/$/, "");
  const code = await issueDeliveryPortalProjectAccessCode(params.projectId);
  const portalUrl = `${base}/delivery/p/${params.projectId}`;
  const portalUrlWithCode = `${portalUrl}?code=${code}`;

  let sent = 0;
  let skipped = 0;

  for (const to of emails) {
    try {
      await sendEmail({
        to,
        template: "delivery-milestone-complete",
        version: VERSION,
        metadata: {
          brandSubtitle: "Project delivery",
          clientName: detail.project.clientName,
          projectTitle: detail.project.title,
          milestoneTitle: params.milestoneTitle,
          portalUrl,
          portalUrlWithCode,
          accessCode: code,
        },
      });
      sent += 1;
    } catch (error) {
      skipped += 1;
      if (process.env.NODE_ENV !== "production") {
        console.info(`[delivery-portal] milestone email failed to=${to}`, error);
      }
    }
  }

  return { sent, skipped };
}

/** Load milestone title + project id for notify hook. */
export async function getMilestoneNotifyContext(milestoneId: string): Promise<{
  projectId: string;
  title: string;
  wasCompleted: boolean;
} | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();
  const rows = asRows<{ project_id: string; title: string; completed_at: string | null }>(
    await sql`
      SELECT project_id, title, completed_at
      FROM agency_project_milestones
      WHERE id = ${milestoneId}::uuid
      LIMIT 1
    `,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    projectId: row.project_id,
    title: row.title,
    wasCompleted: Boolean(row.completed_at),
  };
}