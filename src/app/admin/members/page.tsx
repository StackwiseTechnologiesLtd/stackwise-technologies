import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminMembersPanel } from "@/components/admin/members/AdminMembersPanel";
import { getAdminSession } from "@/lib/auth/session";
import { isAllowedAdminEmail } from "@/lib/otp/identity";
import { redirect } from "next/navigation";

export default async function AdminMembersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login?next=/admin/members");
  if (!isAllowedAdminEmail(session.email)) {
    redirect("/admin");
  }

  return (
    <div>
      <AdminPageHeader
        title="Members"
        description="Invite portal members, control Instagram and content calendar access, and review the owner vs portal permission matrix."
      />
      <AdminMembersPanel />
    </div>
  );
}