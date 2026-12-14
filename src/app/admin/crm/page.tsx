import { CrmWorkspace } from "@/components/admin/crm/CrmWorkspace";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { parseCrmLeadSourceParam, parseCrmSavedView } from "@/lib/crm/saved-views";

export default async function CrmPage({
  searchParams,
}: {
  searchParams: Promise<{ o?: string; view?: string; leadSource?: string }>;
}) {
  const q = await searchParams;
  const initialOpportunityId = q.o?.trim() || null;
  const initialSavedView = parseCrmSavedView(q.view);
  const initialLeadSource = parseCrmLeadSourceParam(q.leadSource);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="CRM"
        description="Primary pipeline for qualified leads (default ≥45% fit). Inbox and harvest stay under Growth for triage and replies."
      />
      <CrmWorkspace
        initialOpportunityId={initialOpportunityId}
        initialSavedView={initialSavedView}
        initialLeadSource={initialLeadSource}
      />
    </div>
  );
}
