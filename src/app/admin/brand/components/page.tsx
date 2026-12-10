import { BrandComponentsLibrary } from "@/components/admin/brand/BrandComponentsLibrary";
import { getAdminSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Components",
};

export default async function AdminBrandComponentsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return <BrandComponentsLibrary />;
}