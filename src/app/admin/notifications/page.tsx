import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ContentCalendarDigestSettings } from "@/components/admin/content-calendar/ContentCalendarDigestSettings";
import { ContentCalendarEmailPreview } from "@/components/admin/content-calendar/ContentCalendarEmailPreview";
import Link from "next/link";

import "@/components/admin/content-calendar/content-calendar.css";

export default function AdminNotificationsPage() {
  return (
    <div>
      <AdminPageHeader
        title="Notifications"
        description="Daily content brief settings and live digest preview. Transactional template gallery: Brand → Email samples."
      />
      <div className="content-cal-panel mb-6 overflow-hidden">
        <ContentCalendarDigestSettings variant="page" />
        <div className="border-t border-[var(--admin-border)] px-4 py-3 text-xs text-muted sm:px-5">
          <Link href="/admin/brand/email-samples" className="text-accent hover:underline">
            All transactional email samples
          </Link>
          <span className="mx-2 opacity-40">·</span>
          <Link href="/admin/content-calendar" className="text-accent hover:underline">
            Open content calendar
          </Link>
          <span className="mx-2 opacity-40">·</span>
          Agency threshold alerts use{" "}
          <code className="text-foreground">AGENCY_ALERT_EMAILS</code> (see agency overview).
        </div>
      </div>

      <div className="content-cal-panel overflow-hidden">
        <ContentCalendarEmailPreview />
      </div>
    </div>
  );
}