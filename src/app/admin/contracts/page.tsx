import { redirect } from "next/navigation";
import { ContractsList } from "@/components/admin/ContractsList";
import { getAdminSession } from "@/lib/auth/session";
import { isDemoAdminSlug } from "@/lib/admin/demo-admin-slugs";
import { listContractEngagements } from "@/lib/db/contracts";

export default async function AdminContractsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const engagements = (await listContractEngagements()).filter(
    (row) => !isDemoAdminSlug(row.slug),
  );

  return <ContractsList engagements={engagements} />;
}
