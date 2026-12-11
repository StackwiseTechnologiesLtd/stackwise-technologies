import { AdminHome } from "@/components/admin/AdminHome";
import { getAdminSession } from "@/lib/auth/session";
import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { isDatabaseConfigured } from "@/lib/db/postgres";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await getAdminSession();
  let integrationServices: Awaited<
    ReturnType<typeof getIntegrationsStatus>
  >["services"] | null = null;
  if (isDatabaseConfigured()) {
    try {
      const status = await getIntegrationsStatus();
      integrationServices = status.services;
    } catch {
      integrationServices = null;
    }
  }
  return (
    <Suspense fallback={<p className="text-sm text-[#737373]">Loading…</p>}>
      <AdminHome email={session?.email ?? ""} integrationServices={integrationServices} />
    </Suspense>
  );
}
