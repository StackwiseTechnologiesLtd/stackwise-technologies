import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DeliveryPortalView } from "@/components/delivery/DeliveryPortalView";
import { deliveryProjectSampleCatalog } from "@/lib/agency/sample-delivery-projects";
import { isAdminDevPreviewsEnabled } from "@/lib/admin/dev-previews";
import { getAdminSession } from "@/lib/auth/session";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminProjectSamplesPage() {
  if (!isAdminDevPreviewsEnabled()) notFound();
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="space-y-8 pb-10">
      <AdminPageHeader
        title="Sample delivery projects"
        description="Static fixtures for client-portal layout and copy. Seed into Neon for real invites + OTP with npm run demos:delivery."
      />
      <p className="text-sm text-muted">
        <Link href="/admin/projects" className="text-accent hover:underline">
          Back to projects
        </Link>
      </p>
      {deliveryProjectSampleCatalog.map((sample) => {
        const detail = sample.build();
        const updatedLabel = new Date(detail.project.updatedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        return (
          <section
            key={sample.key}
            className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-panel)]"
          >
            <div className="border-b border-[var(--admin-border)] px-4 py-4 sm:px-6">
              <h2 className="text-base font-semibold text-foreground">{sample.label}</h2>
              <p className="mt-1 text-sm text-muted">{sample.description}</p>
              <p className="mt-2 text-xs text-muted">
                Seed invite email: <code className="text-foreground">{sample.seedClientEmail}</code>
              </p>
            </div>
            <div className="mx-auto max-w-lg bg-background px-4 py-6">
              <DeliveryPortalView detail={detail} updatedLabel={updatedLabel} />
            </div>
          </section>
        );
      })}
    </div>
  );
}