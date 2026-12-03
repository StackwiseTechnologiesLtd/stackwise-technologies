import { ContentCalendarTeamPanel } from "@/components/admin/content-calendar/ContentCalendarTeamPanel";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import { getContentCalendarAccessForEmail } from "@/lib/content-calendar/access";

export default async function ContentCalendarTeamPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const access = await getContentCalendarAccessForEmail(session.email);
  if (!access?.canManageTeam) redirect("/admin/content-calendar");

  return <ContentCalendarTeamPanel />;
}