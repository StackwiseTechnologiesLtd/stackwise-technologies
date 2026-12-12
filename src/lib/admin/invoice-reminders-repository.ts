import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { rowToPaymentLink, type PaymentLink, type PaymentLinkRow } from "@/lib/payments/types";

async function ready() {
  if (!isDatabaseConfigured()) return false;
  await ensureSchema();
  return true;
}

/** @returns false when this link already received a reminder today. */
export async function claimPaymentLinkReminder(input: {
  paymentLinkId: string;
  dayKey: string;
  customerEmail: string;
}): Promise<boolean> {
  if (!(await ready())) return true;
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      INSERT INTO payment_link_reminder_deliveries (
        id, payment_link_id, day_key, customer_email
      ) VALUES (
        ${crypto.randomUUID()}::uuid,
        ${input.paymentLinkId}::uuid,
        ${input.dayKey},
        ${input.customerEmail}
      )
      ON CONFLICT (payment_link_id, day_key) DO NOTHING
      RETURNING id
    `,
  );
  return rows.length > 0;
}

export async function releasePaymentLinkReminder(
  paymentLinkId: string,
  dayKey: string,
): Promise<void> {
  if (!(await ready())) return;
  const sql = getSql();
  await sql`
    DELETE FROM payment_link_reminder_deliveries
    WHERE payment_link_id = ${paymentLinkId}::uuid
      AND day_key = ${dayKey}
  `;
}

export async function listPaymentLinksEligibleForReminder(input: {
  minDaysOpen: number;
  maxAgeDays: number;
  includeTest: boolean;
  limit?: number;
}): Promise<PaymentLink[]> {
  if (!(await ready())) return [];
  const sql = getSql();
  const limit = Math.min(Math.max(input.limit ?? 40, 1), 100);

  const rows = asRows<PaymentLinkRow>(
    await sql`
      SELECT
        id, slug, customer_name, customer_email, currency,
        amount_usd, amount_local, exchange_rate, status, line_items,
        notes, kpay_payment_id, kpay_reference, kpay_is_test, paystack_reference,
        gateway_url, allowed_payment_methods, invoice_number, sent_at, paid_at,
        receipt_sent_at, payment_source, payment_method, amount_received_usd,
        amount_received_local, collected_at, payment_reference, payment_notes,
        contract_engagement_id, created_at, updated_at
      FROM payment_links
      WHERE status IN ('SENT', 'PENDING')
        AND TRIM(COALESCE(customer_email, '')) <> ''
        AND slug NOT ILIKE 'demo-%'
        AND (${input.includeTest} OR COALESCE(kpay_is_test, false) = false)
        AND COALESCE(sent_at, created_at) < NOW() - (${input.minDaysOpen}::int || ' days')::interval
        AND COALESCE(sent_at, created_at) > NOW() - (${input.maxAgeDays}::int || ' days')::interval
      ORDER BY COALESCE(sent_at, created_at) ASC
      LIMIT ${limit}
    `,
  );

  return rows.map(rowToPaymentLink);
}