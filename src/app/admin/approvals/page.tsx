import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ApprovalsPanel } from "@/components/admin/ApprovalsPanel";

export const dynamic = "force-dynamic";

export default function AdminApprovalsPage() {
  return (
    <div>
      <AdminPageHeader
        title="Approvals"
        description="Read each outreach letter or agreement, change it, and approve or decline the send."
      />
      <ApprovalsPanel />
    </div>
  );
}
