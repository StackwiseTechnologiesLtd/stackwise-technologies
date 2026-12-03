import { redirect } from "next/navigation";

export default function ContentCalendarTeamRedirectPage() {
  redirect("/admin/members");
}