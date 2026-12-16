import { shouldAutoSyncLeadToCrm } from "@/lib/crm/auto-sync";
import { ensureGrowthLeadInCrm } from "@/lib/crm/repository";
import type { LeadSource } from "@/lib/growth/types";

const sourceLabels: Record<LeadSource, string> = {
  harvest: "harvest",
  huginn: "Huginn",
  freehire: "Jobs",
  linkedin_jobs: "LinkedIn Jobs",
  firecrawl: "Firecrawl",
  serp_prospect: "SERP prospect",
  manual: "manual capture",
  instagram: "Instagram DM",
};

export async function syncIngestedLeadToCrm(
  growthLeadId: string,
  leadSource: LeadSource,
  compositeScore: number,
): Promise<void> {
  if (!shouldAutoSyncLeadToCrm(compositeScore)) return;

  const label = sourceLabels[leadSource] ?? leadSource;
  try {
    await ensureGrowthLeadInCrm(growthLeadId, {
      activityNote: `Lead entered pipeline via ${label}`,
    });
  } catch (error) {
    console.error("[crm] auto-sync failed for lead", growthLeadId, error);
  }
}
