import type { OperatorApproval } from "@/lib/ops/approvals";
import type { CompanyPulse } from "@/lib/ops/company-pulse";
import {
  formatMarcOperatorContextForFacts,
  getMarcOperatorContext,
} from "@/lib/ops/marc-operator-context";
import { formatMarcContractsForFacts } from "@/lib/ops/marc-tool-contracts";

type BuildMarcChatFactsInput = {
  pulse: CompanyPulse | null;
  pending: OperatorApproval[];
  followUpCount: number;
};

export async function buildMarcChatFacts(input: BuildMarcChatFactsInput): Promise<string> {
  const ctx = await getMarcOperatorContext();
  const operator = formatMarcOperatorContextForFacts(ctx);

  return [
    input.pulse?.headline ?? "Company pulse unavailable.",
    input.pending.length
      ? `Waiting sends: ${input.pending.map((item) => item.title).join("; ")}`
      : "No sends waiting.",
    input.followUpCount
      ? `${input.followUpCount} follow-ups due.`
      : "No follow-ups due.",
    input.pulse?.crmActive
      ? `${input.pulse.crmActive} active CRM opportunities.`
      : "CRM counts unavailable.",
    operator,
    "Tools: web search, Slack notes, integration status, CRM, Cal.com slots (next slots), outreach stats, save focus to …. Email/agreements/LinkedIn paste wait on Approvals.",
    `Tool contracts (do not call without prerequisites): ${formatMarcContractsForFacts([
      "calcom_status",
      "calcom_slots",
      "linkedin_sync",
      "linkedin_draft",
      "run_outreach",
    ])}`,
  ].join(" ");
}