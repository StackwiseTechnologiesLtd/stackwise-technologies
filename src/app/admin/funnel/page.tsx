import { redirect } from "next/navigation";
import { AgencyFunnelPanel } from "@/components/admin/AgencyFunnelPanel";
import { parseFunnelWindowParam } from "@/lib/admin/funnel";
import { getAdminSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminFunnelPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { days } = await searchParams;
  return <AgencyFunnelPanel initialDays={parseFunnelWindowParam(days)} />;
}