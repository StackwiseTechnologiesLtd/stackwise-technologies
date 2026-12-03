import { redirect } from "next/navigation";

export default function InstagramTeamRedirectPage() {
  redirect("/admin/members");
}