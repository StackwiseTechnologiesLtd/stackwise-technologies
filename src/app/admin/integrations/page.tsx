import { IntegrationsWorkspace } from "@/components/admin/IntegrationsWorkspace";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminIntegrationsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <IntegrationsWorkspace />
    </div>
  );
}