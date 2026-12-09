import { AdminHome } from "@/components/admin/AdminHome";
import { getAdminSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await getAdminSession();
  return <AdminHome email={session?.email ?? ""} />;
}
