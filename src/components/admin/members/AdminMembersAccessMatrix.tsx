import Link from "next/link";

const ROWS: { label: string; owner: boolean; portal: boolean | "if_granted" }[] = [
  { label: "Agency overview, projects, revenue", owner: true, portal: false },
  { label: "CRM & growth pipeline", owner: true, portal: false },
  { label: "Instagram DM portal", owner: true, portal: "if_granted" },
  { label: "Content calendar (view, edit, create)", owner: true, portal: "if_granted" },
  { label: "Invite & manage portal members", owner: true, portal: false },
  { label: "Instagram Meta app secrets & connection", owner: true, portal: false },
  { label: "Brand guidelines client portal invites", owner: true, portal: false },
];

function Cell({ value }: { value: boolean | "if_granted" }) {
  if (value === true) {
    return (
      <span className="inline-flex size-6 items-center justify-center text-accent" aria-label="Yes">
        ✓
      </span>
    );
  }
  if (value === "if_granted") {
    return <span className="text-xs text-muted">If granted</span>;
  }
  return (
    <span className="inline-flex size-6 items-center justify-center text-muted" aria-hidden>
      —
    </span>
  );
}

export function AdminMembersAccessMatrix() {
  return (
    <section className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)] p-5 sm:p-6">
      <h2 className="text-base font-semibold">Roles & access</h2>
      <p className="mt-1 text-sm text-muted">
        <strong className="font-medium text-foreground">Owners</strong> are emails in{" "}
        <code className="text-xs">ADMIN_EMAILS</code> (env).{" "}
        <strong className="font-medium text-foreground">Portal members</strong> sign in with OTP and
        only see the portals you enable on the Members tab. Client brand access is managed separately
        on{" "}
        <Link href="/admin/brand-portal" className="text-accent underline">
          Brand access
        </Link>
        .
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="pb-2 pr-4 font-medium">Capability</th>
              <th className="pb-2 pr-4 text-center font-medium">Owner</th>
              <th className="pb-2 text-center font-medium">Portal member</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-t border-[var(--admin-border)]">
                <td className="py-2.5 pr-4 text-foreground">{row.label}</td>
                <td className="py-2.5 pr-4 text-center">
                  <Cell value={row.owner} />
                </td>
                <td className="py-2.5 text-center">
                  <Cell value={row.portal} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}