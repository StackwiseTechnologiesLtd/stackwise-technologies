import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AgencyCreateProjectForm } from "@/components/admin/agency/AgencyCreateProjectForm";
import { AgencyProjectsList } from "@/components/admin/agency/AgencyProjectsList";
import { isAdminDevPreviewsEnabled } from "@/lib/admin/dev-previews";
import { getAdminSession } from "@/lib/auth/session";

export default async function AdminProjectsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const devPreviews = isAdminDevPreviewsEnabled();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Projects"
        description="Delivery projects in a sortable table. Clients track milestones on the private portal you invite from each project."
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <AgencyCreateProjectForm />
        {devPreviews ? (
          <p className="text-sm text-muted sm:max-w-xs sm:pt-2">
            <Link href="/admin/projects/samples" className="text-accent hover:underline">
              Sample portals
            </Link>{" "}
            (local dev)
          </p>
        ) : null}
      </div>
      <AgencyProjectsList />
    </div>
  );
}