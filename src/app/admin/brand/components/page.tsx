import { BrandComponentsLibrary } from "@/components/admin/brand/BrandComponentsLibrary";
import { loadIngotComponentSources } from "@/lib/admin/ingot-sources.server";
import { loadSwdsComponentSources } from "@/lib/admin/swds-sources.server";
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
  const swdsSources = loadSwdsComponentSources();
  return <BrandComponentsLibrary ingotSources={ingotSources} swdsSources={swdsSources} />;
}