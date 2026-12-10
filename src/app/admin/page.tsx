import { AdminHome } from "@/components/admin/AdminHome";
import { getAdminSession } from "@/lib/auth/session";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await getAdminSession();
  return (
    <Suspense fallback={<p className="text-sm text-[#737373]">Loading…</p>}>
      <AdminHome email={session?.email ?? ""} />
    </Suspense>
  );
}
