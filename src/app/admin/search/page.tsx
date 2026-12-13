import { redirect } from "next/navigation";
import { AgencySearchPanel } from "@/components/admin/AgencySearchPanel";
import { getAdminSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { q } = await searchParams;
  return <AgencySearchPanel initialQuery={q?.trim() ?? ""} />;
}