import type { AgencyOverviewPayload } from "@/lib/admin/agency-overview-types";
import { agencyAlertThresholds } from "@/lib/admin/agency-alert-config";
import { getCalComKeyExpiryAttention } from "@/lib/integrations/cal-com-key-expiry";
import { isPlatformSessionActive } from "@/lib/growth/platform-session";
import type { GrowthPlatform } from "@/lib/growth/types";

export type AgencyAttentionTone = "warn" | "danger" | "default";

export type AgencyAttentionItem = {
  label: string;
  href: string;
  tone: AgencyAttentionTone;
};

/** Same rules as the Overview “Due soon” panel — usable from UI and alert jobs. */
export function buildAgencyAttentionItems(
  data: AgencyOverviewPayload,
): AgencyAttentionItem[] {
  const core: AgencyAttentionItem[] = [];
  const social: AgencyAttentionItem[] = [];
  const thresholds = agencyAlertThresholds();

  if (data.operations.pendingApprovals > 0) {
    core.push({
      label: `${data.operations.pendingApprovals} Marc send${data.operations.pendingApprovals === 1 ? "" : "s"} waiting on you`,
      href: "/admin/approvals",
      tone: "danger",
    });
  }
  if (data.operations.followUpsDue > 0) {
    core.push({
      label: `${data.operations.followUpsDue} follow-up${data.operations.followUpsDue === 1 ? "" : "s"} due`,
      href: "/admin/approvals",
      tone: "warn",
    });
  }

  const dueSoon = data.delivery?.dueSoon?.length ?? 0;
  if (dueSoon > 0) {
    core.push({
      label: `${dueSoon} delivery milestone${dueSoon === 1 ? "" : "s"} due within 14 days`,
      href: "/admin/projects",
      tone: "warn",
    });
  }
  if (data.revenue.agreementsStale14d > 0) {
    core.push({
      label: `${data.revenue.agreementsStale14d} agreement${data.revenue.agreementsStale14d === 1 ? "" : "s"} with client 14+ days`,
      href: "/admin/contracts?bucket=awaiting&stale=14",
      tone: "warn",
    });
  } else if (data.revenue.pendingAgreements > 0) {
    core.push({
      label: `${data.revenue.pendingAgreements} agreements waiting on clients`,
      href: "/admin/contracts?bucket=awaiting",
      tone: "warn",
    });
  }
  if (data.revenue.openInvoicesStale30d > 0) {
    core.push({
      label: `${data.revenue.openInvoicesStale30d} open invoice${data.revenue.openInvoicesStale30d === 1 ? "" : "s"} older than 30 days`,
      href: "/admin/payment-links?bucket=sent&stale=30",
      tone: "danger",
    });
  }
  if (data.revenue.openInvoicesStale7d > 0) {
    core.push({
      label: `${data.revenue.openInvoicesStale7d} open invoice${data.revenue.openInvoicesStale7d === 1 ? "" : "s"} older than 7 days`,
      href: "/admin/payment-links?bucket=sent&stale=7",
      tone: "warn",
    });
  } else if (data.revenue.openPaymentLinks > 0) {
    core.push({
      label: `${data.revenue.openPaymentLinks} payment links still open`,
      href: "/admin/payment-links",
      tone: "default",
    });
  }
  if (data.revenue.draftPaymentLinks > 0) {
    core.push({
      label: `${data.revenue.draftPaymentLinks} draft invoices not sent yet`,
      href: "/admin/payment-links/new",
      tone: "warn",
    });
  }

  if (data.growth.triageLeads >= thresholds.triageLeadsMin) {
    core.push({
      label: `${data.growth.triageLeads} leads waiting in the inbox`,
      href: "/admin/growth/inbox",
      tone: "warn",
    });
  }
  if (!data.integrations.ingestSecretConfigured) {
    core.push({
      label: "Integrations ingest secret not set — Huginn/freehire will 401",
      href: "/admin/integrations",
      tone: "warn",
    });
  }
  const calKey = getCalComKeyExpiryAttention();
  if (calKey) core.push(calKey);

  if (data.instagram.metrics.failedThisWeek >= thresholds.instagramFailedMin) {
    social.push({
      label: `${data.instagram.metrics.failedThisWeek} Instagram sends failed this week`,
      href: "/admin/instagram/activity?status=failed",
      tone: "danger",
    });
  }
  if (data.instagram.metrics.queuedNow > 0) {
    social.push({
      label: `${data.instagram.metrics.queuedNow} Instagram deliveries queued`,
      href: "/admin/instagram/activity",
      tone: "default",
    });
  }
  if (data.instagram.status.dryRunMode) {
    social.push({
      label: "Instagram dry run is on. DMs are logged, not sent live.",
      href: "/admin/instagram/connection",
      tone: "warn",
    });
  }
  const sessions = data.integrations.platformSessions;
  function pushPlatformSignIn(platform: GrowthPlatform, required: boolean) {
    if (isPlatformSessionActive(sessions, platform)) return;
    const row = sessions.find((s) => s.platform === platform);
    if (!required && !row?.connected) return;
    const name = platform === "linkedin" ? "LinkedIn" : "X";
    const detail =
      row?.sessionStatus && row.sessionStatus !== "disconnected"
        ? ` (${row.sessionStatus})`
        : "";
    social.push({
      label: `${name} sign-in needed for harvest${detail}`,
      href: `/admin/growth/connect?platform=${platform}`,
      tone: "warn",
    });
  }
  pushPlatformSignIn("linkedin", true);
  pushPlatformSignIn("x", false);

  return [...core, ...social];
}

export function countUrgentAttention(items: AgencyAttentionItem[]): number {
  return items.filter((i) => i.tone === "warn" || i.tone === "danger").length;
}