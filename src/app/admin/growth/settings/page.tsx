import { GrowthSettingsPanel } from "@/components/admin/growth/GrowthSettingsPanel";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function GrowthSettingsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Growth settings"
        description="ICP scoring rules and advanced cookie upload. Connect platforms on Agency → Integrations."
      />
      <GrowthSettingsPanel />
    </div>
  );
}
