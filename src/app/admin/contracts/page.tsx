import { redirect } from "next/navigation";
import { ContractsList } from "@/components/admin/ContractsList";
import { getAdminSession } from "@/lib/auth/session";
import { isDemoAdminSlug } from "@/lib/admin/demo-admin-slugs";
import type { ContractBucket } from "@/lib/contracts/types";
import { listContractEngagements } from "@/lib/db/contracts";

type ContractsFilter = "all" | ContractBucket;

function parseBucket(value: string | undefined): ContractsFilter {
  if (value === "active" || value === "awaiting" || value === "draft" || value === "ended") {
    return value;
  }
  return "all";
}

export default async function AdminContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ bucket?: string; stale?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const query = await searchParams;
  const initialFilter = parseBucket(query.bucket);
  const staleRaw = query.stale ? Number.parseInt(query.stale, 10) : undefined;
  const staleMinDays =
    staleRaw != null && Number.isFinite(staleRaw) && staleRaw > 0 ? staleRaw : undefined;

  const engagements = (await listContractEngagements()).filter(
    (row) => !isDemoAdminSlug(row.slug),
  );

  return (
    <ContractsList
      engagements={engagements}
      initialFilter={initialFilter}
      staleMinDays={staleMinDays}
    />
  );
}
