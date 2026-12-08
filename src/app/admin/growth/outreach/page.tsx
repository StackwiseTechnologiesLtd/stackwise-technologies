"use client";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { GrowthOutreachPanel } from "@/components/admin/growth/GrowthOutreachPanel";

export default function GrowthOutreachPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Email outreach"
        description="Read each draft, edit it, and approve the ones that should go out."
      />
      <GrowthOutreachPanel />
    </div>
  );
}
