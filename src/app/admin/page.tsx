import { AdminHome } from "@/components/admin/AdminHome";
import { getAdminSession } from "@/lib/auth/session";
import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { isDatabaseConfigured } from "@/lib/db/postgres";
import { adminGreetingHeading } from "@/lib/admin/greeting";
import { buildAgencyAttentionItems } from "@/lib/admin/agency-attention";
import type { AgencyAttentionItem } from "@/lib/admin/agency-attention";
import { getAgencyOverview } from "@/lib/admin/agency-overview";
import { getCompanyPulse } from "@/lib/ops/company-pulse";
import type { CompanyPulse } from "@/lib/ops/company-pulse";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await getAdminSession();
  let integrationServices: Awaited<
    ReturnType<typeof getIntegrationsStatus>
  >["services"] | null = null;
  let platformSessions: Awaited<
    ReturnType<typeof getIntegrationsStatus>
  >["platformSessions"] | null = null;
  let companyPulse: CompanyPulse | null = null;
  let attentionItems: AgencyAttentionItem[] = [];
  if (isDatabaseConfigured()) {
    try {
      const status = await getIntegrationsStatus();
      integrationServices = status.services;
      platformSessions = status.platformSessions;
    } catch {
      integrationServices = null;
    }
    try {
      companyPulse = await getCompanyPulse();
    } catch {
      companyPulse = null;
    }
    try {
      const overview = await getAgencyOverview();
      attentionItems = buildAgencyAttentionItems(overview).slice(0, 5);
    } catch {
      attentionItems = [];
    }
  }
  return (
    <Suspense fallback={<p className="text-sm text-[#737373]">Loading…</p>}>
      <AdminHome
        email={session?.email ?? ""}
        greetingHeading={adminGreetingHeading(
          session?.email ?? "",
          process.env.TIMEZONE || "Africa/Nairobi",
        )}
        integrationServices={integrationServices}
        platformSessions={platformSessions}
        companyPulse={companyPulse}
        attentionItems={attentionItems}
      />
    </Suspense>
  );
}
