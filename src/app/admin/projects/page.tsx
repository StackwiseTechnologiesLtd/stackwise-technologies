import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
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
      {devPreviews ? (
        <p className="text-sm text-muted">
          <Link href="/admin/projects/samples" className="text-accent hover:underline">
            View sample delivery portals
          </Link>{" "}
          (local dev only —{" "}
          <code className="text-foreground">npm run demos:delivery</code> to seed Neon).
        </p>
      ) : null}
      <AgencyProjectsList />
    </div>
  );
}