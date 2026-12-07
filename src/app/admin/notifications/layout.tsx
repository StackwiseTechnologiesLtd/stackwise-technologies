import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import { getContentCalendarAccessForEmail } from "@/lib/content-calendar/access";
import { isAllowedAdminEmail, normalizeAdminEmail } from "@/lib/otp/identity";

export default async function AdminNotificationsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login?next=/admin/notifications");

  const email = normalizeAdminEmail(session.email);
  if (!email) redirect("/admin/login");

  if (!isAllowedAdminEmail(email)) {
    const access = await getContentCalendarAccessForEmail(email);
    if (!access) redirect("/admin/login");
  }

  return children;
}