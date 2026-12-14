import {
  getMaintenanceSubscriptionById,
  saveMaintenanceSubscription,
} from "@/lib/db/maintenance-subscriptions";
import { sendMaintenanceSubscriptionEmail } from "@/lib/emails/subscriptions";
import { validateRecipientEmail } from "@/lib/growth/recipient-email";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import type { MaintenanceSubscription } from "@/lib/subscriptions/types";

export type SubscriptionEmailSendResult =
  | { outcome: "sent"; subscription: MaintenanceSubscription }
  | { outcome: "duplicate_skipped"; reason: string }
  | { outcome: "invalid_email"; reason: string }
  | { outcome: "not_found" };

async function claimSubscriptionEmailSend(
  subscriptionId: string,
  allowResend: boolean,
): Promise<boolean> {
  if (!isDatabaseConfigured()) return true;
  await ensureSchema();
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      UPDATE maintenance_subscriptions
      SET
        sent_at = NOW(),
        updated_at = NOW(),
        status = CASE WHEN status = 'DRAFT' THEN 'SENT' ELSE status END
      WHERE id = ${subscriptionId}::uuid
        AND (
          sent_at IS NULL
          OR (${allowResend}::boolean AND sent_at < NOW() - INTERVAL '3 minutes')
        )
      RETURNING id
    `,
  );
  return rows.length > 0;
}

async function rollbackSubscriptionSendClaim(subscriptionId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await ensureSchema();
  const sql = getSql();
  await sql`
    UPDATE maintenance_subscriptions
    SET
      sent_at = NULL,
      status = CASE WHEN status = 'SENT' THEN 'DRAFT' ELSE status END,
      updated_at = NOW()
    WHERE id = ${subscriptionId}::uuid
      AND sent_at >= NOW() - INTERVAL '2 minutes'
      AND status IN ('DRAFT', 'SENT')
  `;
}

export async function sendValidatedMaintenanceSubscriptionEmail(
  subscriptionId: string,
  options?: { intentionalResend?: boolean },
): Promise<SubscriptionEmailSendResult> {
  const subscription = await getMaintenanceSubscriptionById(subscriptionId);
  if (!subscription) return { outcome: "not_found" };

  const check = await validateRecipientEmail(subscription.customerEmail);
  if (!check.ok) {
    return { outcome: "invalid_email", reason: check.reason ?? "Invalid customer email" };
  }

  const allowResend = Boolean(options?.intentionalResend || subscription.sentAt);
  const claimed = await claimSubscriptionEmailSend(subscription.id, allowResend);
  if (!claimed) {
    return {
      outcome: "duplicate_skipped",
      reason: "Subscription invite already sent recently — wait a few minutes to resend",
    };
  }

  try {
    await sendMaintenanceSubscriptionEmail(subscription);
    const updated = await saveMaintenanceSubscription({
      ...subscription,
      status: subscription.status === "DRAFT" ? "SENT" : subscription.status,
      sentAt: Date.now(),
      updatedAt: Date.now(),
    });
    return { outcome: "sent", subscription: updated };
  } catch (error) {
    await rollbackSubscriptionSendClaim(subscription.id);
    throw error;
  }
}