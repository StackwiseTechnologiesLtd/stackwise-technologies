import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AgencyProjectsList } from "@/components/admin/agency/AgencyProjectsList";
import { getAdminSession } from "@/lib/auth/session";

export default async function AdminProjectsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Projects"
        description="Delivery projects in a sortable table. Clients track milestones on the private portal you invite from each project."
      />
      <p className="text-sm text-muted">
        <Link href="/admin/projects/samples" className="text-accent hover:underline">
          View sample delivery portals
        </Link>{" "}
        (full-detail + start-to-finish fixtures;{" "}
        <code className="text-foreground">npm run demos:delivery</code> to seed Neon).
      </p>
      <AgencyProjectsList />
    </div>
  );
}