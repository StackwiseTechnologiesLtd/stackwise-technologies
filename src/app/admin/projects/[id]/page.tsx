import { isDemoDeliveryProjectId } from "@/lib/agency/sample-delivery-projects";
import { isAdminDevPreviewsEnabled } from "@/lib/admin/dev-previews";
import { notFound, redirect } from "next/navigation";
import { AgencyProjectDetailPanel } from "@/components/admin/agency/AgencyProjectDetail";
import { getAdminSession } from "@/lib/auth/session";

type Props = { params: Promise<{ id: string }> };

export default async function AdminProjectDetailPage({ params }: Props) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { id } = await params;
  if (!isAdminDevPreviewsEnabled() && isDemoDeliveryProjectId(id)) notFound();

  return (
    <AgencyProjectDetailPanel projectId={id} />
  );
}