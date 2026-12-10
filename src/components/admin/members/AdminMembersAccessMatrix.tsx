import Link from "next/link";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { PORTAL_SCOPE_GROUPS } from "@/lib/admin/portal-scopes";

export function AdminMembersAccessMatrix() {
  const portalRows = PORTAL_SCOPE_GROUPS.flatMap((g) =>
    g.scopes.map((s) => ({ group: g.label, ...s })),
  );

  return (
    <section className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)] p-5 sm:p-6">
      <h2 className="text-base font-semibold">Roles & access</h2>
      <p className="mt-1 text-sm text-muted">
        <strong className="font-medium text-foreground">Owners</strong> are listed in{" "}
        <code className="text-xs">ADMIN_EMAILS</code>.{" "}
        <strong className="font-medium text-foreground">Portal members</strong> get only the
        areas you enable in the invite modal. Client brand portals (separate product login) are
        managed on{" "}
        <Link href="/admin/brand-portal" className="text-accent underline">
          Brand access
        </Link>
        .
      </p>
      <div className="mt-4">
        <AdminDataTable
          rows={[
            ...portalRows.map((row) => ({
              id: row.id,
              label: row.label,
              group: row.group,
              owner: "Yes",
              portal: "If granted",
            })),
            {
              id: "members",
              label: "Members & invites",
              group: "Agency",
              owner: "Yes",
              portal: "—",
            },
          ]}
          rowKey={(row) => row.id}
          searchable={false}
          defaultOrderBy="area"
          minWidth="640px"
          searchText={(row) => `${row.label} ${row.group}`}
          columns={[
            {
              id: "area",
              label: "Area",
              sortValue: (row) => row.label,
              render: (row) => row.label,
            },
            {
              id: "section",
              label: "Section",
              sortValue: (row) => row.group,
              className: "text-muted",
              render: (row) => row.group,
            },
            {
              id: "owner",
              label: "Owner",
              sortValue: (row) => row.owner,
              render: (row) => <span className="text-accent">{row.owner === "Yes" ? "✓" : row.owner}</span>,
            },
            {
              id: "portal",
              label: "Portal member",
              sortValue: (row) => row.portal,
              className: "text-xs text-muted",
              render: (row) => row.portal,
            },
          ]}
        />
      </div>
    </section>
  );
}