import { BrandComponentsLibrary } from "@/components/admin/brand/BrandComponentsLibrary";
import { loadIngotComponentSources } from "@/lib/admin/ingot-sources.server";
import { loadStackwiseComponentSources } from "@/lib/admin/stackwise-component-sources.server";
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
  const stackwiseSources = loadStackwiseComponentSources();
  return (
    <BrandComponentsLibrary ingotSources={ingotSources} stackwiseSources={stackwiseSources} />
  );
}