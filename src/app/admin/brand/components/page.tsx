import { BrandComponentsLibrary } from "@/components/admin/brand/BrandComponentsLibrary";
import { loadIngotComponentSources } from "@/lib/admin/ingot-sources.server";
import { getAdminSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Components",
};

export default async function AdminBrandComponentsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const ingotSources = loadIngotComponentSources();
  return <BrandComponentsLibrary ingotSources={ingotSources} />;
}