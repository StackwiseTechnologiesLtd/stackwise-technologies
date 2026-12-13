import { getAgencyOverview } from "@/lib/admin/agency-overview";
import { buildAgencyAttentionItems } from "@/lib/admin/agency-attention";
import { isDatabaseConfigured } from "@/lib/db/postgres";
import { contractStatusLabel } from "@/lib/contracts/types";
import type { PaymentLinkStatus } from "@/lib/payments/types";

const OPEN_LINK_STATUSES: PaymentLinkStatus[] = ["SENT", "PENDING"];

function formatMoney(usd: number): string {
  return `$${usd.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export async function formatMarcRevenueSummary(): Promise<string> {
  if (!isDatabaseConfigured()) {
    return "I can't reach the database for revenue numbers.";
  }

  let data;
  try {
    data = await getAgencyOverview();
  } catch {
    return "I couldn't load revenue from the workspace. Check Neon and try again.";
  }

  const { revenue } = data;
  const lines: string[] = ["*Revenue & collection*"];

  lines.push(
    "",
    `• ${revenue.openPaymentLinks} payment link${revenue.openPaymentLinks === 1 ? "" : "s"} open (sent / pending)`,
    `• ${revenue.draftPaymentLinks} draft invoice${revenue.draftPaymentLinks === 1 ? "" : "s"} not sent`,
    `• ${revenue.paidLast30Days} paid in the last 30 days`,
    ...(revenue.openInvoicesStale30d > 0
      ? [`• ${revenue.openInvoicesStale30d} open invoice${revenue.openInvoicesStale30d === 1 ? "" : "s"} older than 30 days`]
      : []),
    ...(revenue.openInvoicesStale7d > 0
      ? [`• ${revenue.openInvoicesStale7d} open invoice${revenue.openInvoicesStale7d === 1 ? "" : "s"} older than 7 days`]
      : []),
    ...(revenue.agreementsStale14d > 0
      ? [`• ${revenue.agreementsStale14d} agreement${revenue.agreementsStale14d === 1 ? "" : "s"} with client 14+ days`]
      : []),
    `• ${revenue.pendingAgreements} agreement${revenue.pendingAgreements === 1 ? "" : "s"} waiting on client or review`,
    `• ${revenue.activeSubscriptions} active maintenance subscription${revenue.activeSubscriptions === 1 ? "" : "s"}`,
  );

  const openLinks = revenue.recentPaymentLinks.filter((link) =>
    OPEN_LINK_STATUSES.includes(link.status),
  );
  if (openLinks.length > 0) {
    lines.push("", "*Open invoices (recent)*");
    for (const link of openLinks.slice(0, 5)) {
      lines.push(
        `• ${link.customerName} — ${formatMoney(link.amountUsd)} (${link.status}) · /admin/payment-links`,
      );
    }
  }

  const pendingAgreements = revenue.recentAgreements.filter((row) =>
    ["PENDING_REVIEW", "SENT", "FEEDBACK_RECEIVED", "GENERATING", "GENERATION_FAILED"].includes(
      row.status,
    ),
  );
  if (pendingAgreements.length > 0) {
    lines.push("", "*Agreements in flight*");
    for (const row of pendingAgreements.slice(0, 5)) {
      const title = row.title?.trim() || row.customerName;
      lines.push(
        `• ${title} — ${contractStatusLabel(row.status)} · /admin/contracts`,
      );
    }
  }

  const attention = buildAgencyAttentionItems(data).filter(
    (item) =>
      item.href.startsWith("/admin/payment-links") || item.href.startsWith("/admin/contracts"),
  );
  if (attention.length > 0) {
    lines.push("", "*Needs attention*");
    for (const item of attention) lines.push(`• ${item.label}`);
  }

  lines.push(
    "",
    "I can't charge cards or send agreements from here — those stay on Approvals. Open /admin/payment-links or /admin/contracts to act.",
  );

  return lines.join("\n").trim();
}