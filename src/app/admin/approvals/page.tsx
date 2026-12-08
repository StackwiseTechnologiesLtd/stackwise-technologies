import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ADMIN_PANEL, ADMIN_TABLE_HEAD, ADMIN_TABLE_WRAP } from "@/lib/ui/admin";
import { listOperatorApprovals } from "@/lib/ops/approvals";

export const dynamic = "force-dynamic";

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 16).replace("T", " ");
}

export default async function AdminApprovalsPage() {
  let rows: Awaited<ReturnType<typeof listOperatorApprovals>> = [];
  let error: string | null = null;
  try {
    rows = await listOperatorApprovals();
  } catch {
    error = "Approvals are not in the database yet. Run npm run db:migrate.";
  }

  return (
    <div>
      <AdminPageHeader
        title="Approvals"
        description="Sensitive actions wait for a yes or no in email or Slack. This list is the record of those asks."
      />
      {error ? (
        <p className={`${ADMIN_PANEL} p-5 text-sm text-muted`}>{error}</p>
      ) : rows.length === 0 ? (
        <p className={`${ADMIN_PANEL} p-5 text-sm text-muted`}>
          No approval requests yet. A drafted agreement or an outreach run will land here after it
          emails you.
        </p>
      ) : (
        <div className={ADMIN_TABLE_WRAP}>
          <table className="w-full text-sm">
            <thead className={ADMIN_TABLE_HEAD}>
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Request</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Via</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-[var(--admin-border)]">
                  <td className="px-4 py-3 align-top text-muted">{formatWhen(row.createdAt)}</td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-foreground">{row.title}</div>
                    <div className="mt-1 text-xs text-muted">{row.kind}</div>
                  </td>
                  <td className="px-4 py-3 align-top text-foreground">{row.status}</td>
                  <td className="px-4 py-3 align-top text-muted">
                    {row.decidedVia || row.channels || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
