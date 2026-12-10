import { AdminMarcConversations } from "@/components/admin/AdminMarcConversations";
import { getAdminSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminConversationsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return <AdminMarcConversations />;
}