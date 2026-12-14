import { getAgencyOverview } from "@/lib/admin/agency-overview";
import { getCrmPipelineSummary } from "@/lib/crm/pipeline-summary";
import { getCompanyPulse } from "@/lib/ops/company-pulse";
import { listPendingApprovals } from "@/lib/ops/approvals";
import { getCalComKeyExpiryState } from "@/lib/integrations/cal-com-key-expiry";
import { getMarcOperatorContext } from "@/lib/ops/marc-operator-context";
import { triageBriefLines } from "@/lib/ops/growth-triage-summary";
import type { PipelineStatus } from "@/lib/growth/types";

function funnelHasDeliveryWork(
  byStage: { stage: PipelineStatus; count: number }[],
): boolean {
  const watch: PipelineStatus[] = ["booked", "won", "outreach", "replied"];
  return byStage.some((row) => watch.includes(row.stage) && row.count > 0);
}

/**
 * Deterministic operator brief — same facts as admin home company pulse, with next steps.
 * Used for *What should I work on today?* without calling the LLM.
 */
export async function formatMarcCompanyBrief(): Promise<string> {
  const pulse = await getCompanyPulse();
  if (!pulse) {
    return "I can't reach the database, so I don't have a live brief. Check Neon and try again.";
  }

  const [crm, pending, overview] = await Promise.all([
    getCrmPipelineSummary(),
    listPendingApprovals(),
    getAgencyOverview().catch(() => null),
  ]);

  const operatorCtx = await getMarcOperatorContext();
  const lines: string[] = ["*Today's brief*", pulse.headline];
  if (operatorCtx.focus?.trim()) {
    lines.push(`Focus: ${operatorCtx.focus.trim()}`);
  } else {
    lines.push("Focus not set — tell Marc *save focus to …* when you know this week's priority.");
  }
  const detail: string[] = [];
  const calExpiry = getCalComKeyExpiryState();
  if (calExpiry.message && calExpiry.level !== "none") {
    detail.push(`• ${calExpiry.message}`);
  }
  if (pending.length > 0) {
    for (const item of pending.slice(0, 4)) {
      detail.push(`• Waiting: ${item.title}`);
    }
    detail.push("Open Approvals or say approve when the copy is right.");
  }
  if (pulse.followUpsDue > 0) {
    detail.push(
      `• ${pulse.followUpsDue} follow-up${pulse.followUpsDue === 1 ? "" : "s"} due — say send the follow-ups to draft bumps (nothing sends until you yes).`,
    );
  }
  if (pulse.triageLeads > 0) {
    detail.push(
      `• ${pulse.triageLeads} lead${pulse.triageLeads === 1 ? "" : "s"} to triage — /admin/growth/inbox · say promote top 3 to CRM or promote the top fit and draft outreach`,
    );
    const triageLines = await triageBriefLines();
    if (triageLines.length > 0) detail.push(...triageLines);
  }
  if (pulse.instagramFailed24h > 0) {
    detail.push(
      `• ${pulse.instagramFailed24h} Instagram fail${pulse.instagramFailed24h === 1 ? "" : "s"} (24h) — /admin/instagram/activity · say instagram status`,
    );
  }
  if (crm && crm.activeOpportunities > 0) {
    const hot = crm.byStage.filter((row) => row.count > 0).slice(0, 4);
    const stageBits = hot.map((row) => `${row.label} ${row.count}`).join(", ");
    detail.push(
      `• CRM: ${crm.activeOpportunities} active (${crm.newThisWeek} new this week) — ${stageBits}.`,
    );
  }
  if (overview) {
    const { revenue } = overview;
    const bits: string[] = [];
    if (revenue.openPaymentLinks > 0) bits.push(`${revenue.openPaymentLinks} open invoice${revenue.openPaymentLinks === 1 ? "" : "s"}`);
    if (revenue.draftPaymentLinks > 0) bits.push(`${revenue.draftPaymentLinks} draft`);
    if (revenue.agreementsStale14d > 0) {
      bits.push(
        `${revenue.agreementsStale14d} agreement${revenue.agreementsStale14d === 1 ? "" : "s"} with client 14+ days`,
      );
    } else if (revenue.pendingAgreements > 0) {
      bits.push(
        `${revenue.pendingAgreements} agreement${revenue.pendingAgreements === 1 ? "" : "s"} with client`,
      );
    }
    if (overview.revenue.openInvoicesStale7d > 0) {
      detail.push(
        `• ${overview.revenue.openInvoicesStale7d} open invoice${overview.revenue.openInvoicesStale7d === 1 ? "" : "s"} older than 7 days — /admin/payment-links?bucket=sent&stale=7`,
      );
    }
    if (bits.length > 0) {
      detail.push(`• Revenue: ${bits.join(", ")} — say revenue status or /admin/payment-links`);
    }
    const due = overview.delivery.dueSoon.length;
    if (due > 0) {
      detail.push(
        `• ${due} delivery milestone${due === 1 ? "" : "s"} due within 14 days — /admin/projects · say complete next milestone for a client`,
      );
    }
  }

  if (detail.length > 0) {
    lines.push("", ...detail);
  }

  const actions: string[] = [];
  if (pending.length > 0) actions.push("Clear the approval queue first");
  else if (overview && (overview.revenue.openPaymentLinks > 0 || overview.revenue.draftPaymentLinks > 0)) {
    actions.push("Follow up on open invoices or send drafts");
  } else if (pulse.followUpsDue > 0) actions.push("Draft follow-up bumps");
  if (pulse.triageLeads > 0) {
    actions.push("Triage Growth inbox or promote top fits to CRM");
  }
  if (crm && crm.byStage.find((r) => r.stage === "new" && r.count > 0)) {
    actions.push("Move qualified CRM cards out of New");
  }
  if (crm && funnelHasDeliveryWork(crm.byStage)) {
    actions.push("Say agency journey for reach-out → agreement → delivery");
  }

  if (actions.length === 0) {
    actions.push("Run discover or run outreach if you want fresh pipeline");
    actions.push("Say standup for what moved since midnight");
  }

  lines.push("", "*Suggested order*");
  actions.slice(0, 3).forEach((step, index) => {
    lines.push(`${index + 1}. ${step}`);
  });

  return lines.join("\n").trim();
}