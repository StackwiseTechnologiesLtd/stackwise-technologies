import { AdminHome } from "@/components/admin/AdminHome";
import { getAdminSession } from "@/lib/auth/session";
import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { isDatabaseConfigured } from "@/lib/db/postgres";
import { adminGreetingHeading } from "@/lib/admin/greeting";
import { getCompanyPulse } from "@/lib/ops/company-pulse";
import type { CompanyPulse } from "@/lib/ops/company-pulse";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await getAdminSession();
  let integrationServices: Awaited<
    ReturnType<typeof getIntegrationsStatus>
  >["services"] | null = null;
  let companyPulse: CompanyPulse | null = null;
  if (isDatabaseConfigured()) {
    try {
      const status = await getIntegrationsStatus();
      integrationServices = status.services;
    } catch {
      integrationServices = null;
    }
    try {
      companyPulse = await getCompanyPulse();
    } catch {
      companyPulse = null;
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
        companyPulse={companyPulse}
      />
    </Suspense>
  );
}
