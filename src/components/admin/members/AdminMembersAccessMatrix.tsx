import Link from "next/link";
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
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="pb-2 pr-4 font-medium">Area</th>
              <th className="pb-2 pr-4 font-medium">Section</th>
              <th className="pb-2 pr-4 text-center font-medium">Owner</th>
              <th className="pb-2 text-center font-medium">Portal member</th>
            </tr>
          </thead>
          <tbody>
            {portalRows.map((row) => (
              <tr key={row.id} className="border-t border-[var(--admin-border)]">
                <td className="py-2.5 pr-4 text-foreground">{row.label}</td>
                <td className="py-2.5 pr-4 text-muted">{row.group}</td>
                <td className="py-2.5 pr-4 text-center text-accent">✓</td>
                <td className="py-2.5 text-center text-xs text-muted">If granted</td>
              </tr>
            ))}
            <tr className="border-t border-[var(--admin-border)]">
              <td className="py-2.5 pr-4 text-foreground">Members & invites</td>
              <td className="py-2.5 pr-4 text-muted">Agency</td>
              <td className="py-2.5 pr-4 text-center text-accent">✓</td>
              <td className="py-2.5 text-center text-muted">—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}