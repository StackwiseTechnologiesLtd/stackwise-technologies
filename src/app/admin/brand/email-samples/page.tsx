import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTransactionalEmailGallery } from "@/components/admin/AdminTransactionalEmailGallery";
import { isAdminDevPreviewsEnabled } from "@/lib/admin/dev-previews";
import { getAdminSession } from "@/lib/auth/session";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import "@/components/admin/content-calendar/content-calendar.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Email samples",
};

export default async function AdminBrandEmailSamplesPage() {
  if (!isAdminDevPreviewsEnabled()) notFound();
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  return (
    <div>
      <AdminPageHeader
        title="Transactional email samples"
        description="Preview every Stackwise transactional template in the browser — no SMTP. Header icon uses your local /icons assets."
      />
      <div className="content-cal-panel overflow-hidden">
        <AdminTransactionalEmailGallery />
      </div>
      <p className="mt-4 text-xs text-muted">
        Live content-calendar digest and notification settings live on{" "}
        <Link href="/admin/notifications" className="text-accent hover:underline">
          Notifications
        </Link>
        .
      </p>
    </div>
  );
}