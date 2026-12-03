import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ContentCalendarLayoutClient } from "@/components/admin/content-calendar/ContentCalendarLayoutClient";
import { getAdminSession } from "@/lib/auth/session";
import { getContentCalendarAccessForEmail } from "@/lib/content-calendar/access";

export default async function ContentCalendarPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login?next=/admin/content-calendar");

  const access = await getContentCalendarAccessForEmail(session.email);
  if (!access) redirect("/admin/login");

  return (
    <ContentCalendarLayoutClient
      access={{ canManageTeam: access.canManageTeam }}
    >
      <Suspense fallback={<div className="text-sm text-muted">Loading…</div>}>
        {children}
      </Suspense>
    </ContentCalendarLayoutClient>
  );
}