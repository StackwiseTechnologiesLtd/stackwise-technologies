import {
  buildAgencyAttentionItems,
  type AgencyAttentionItem,
} from "@/lib/admin/agency-attention";
import {
  agencyAlertRecipients,
  publicSiteBase,
} from "@/lib/admin/agency-alert-config";
import { getAgencyOverview } from "@/lib/admin/agency-overview";
import { sendEmail } from "@/lib/emails/sendEmail";
import { formatAgencyAttentionEmailBody } from "@/lib/emails/stackwise-email-layout";

export type AgencyAlertDigestResult =
  | { ok: true; sent: boolean; itemCount: number; recipients: string[] }
  | { ok: false; error: string };

/** Same payload as the daily email, without sending (Phase B.T3 / B.T4). */
export async function previewAgencyAlertDigest(): Promise<{
  items: AgencyAttentionItem[];
  recipients: string[];
  wouldSend: boolean;
}> {
  const recipients = agencyAlertRecipients();
  const overview = await getAgencyOverview();
  const items = buildAgencyAttentionItems(overview);
  return {
    items,
    recipients,
    wouldSend: items.length > 0 && recipients.length > 0,
  };
}

export async function runAgencyAlertDigest(): Promise<AgencyAlertDigestResult> {
  const recipients = agencyAlertRecipients();
  if (recipients.length === 0) {
    return { ok: false, error: "No AGENCY_ALERT_EMAILS or ADMIN_NOTIFY_EMAILS" };
  }

  const overview = await getAgencyOverview();
  const items = buildAgencyAttentionItems(overview);
  if (items.length === 0) {
    return { ok: true, sent: false, itemCount: 0, recipients };
  }

  const base = publicSiteBase();
  const overviewUrl = `${base}/admin`;
  const { bodyText, bodyHtml, preheader } = formatAgencyAttentionEmailBody(items, base);

  await sendEmail({
    to: recipients[0]!,
    bcc: recipients.length > 1 ? recipients.slice(1) : undefined,
    template: "agency-attention",
    version: "0.0.1",
    metadata: {
      itemCount: items.length,
      overviewUrl,
      bodyText,
      bodyHtml,
      preheader,
      emailEyebrow: "Needs attention",
      brandSubtitle: "Agency overview · same list as Due soon on /admin",
      footerBelowNote: "You receive this when the morning agency alert job finds open items.",
    },
  });

  return { ok: true, sent: true, itemCount: items.length, recipients };
}