"use client";

import { ADMIN_INPUT } from "@/lib/ui/admin";
import { useCallback, useState } from "react";
import { useDeferredEffect } from "@/lib/use-deferred-effect";

type InviteRow = {
  id: string;
  email: string;
  expiresAt: string;
  revokedAt: string | null;
  lastViewedAt: string | null;
  createdAt: string;
};

export function AgencyProjectPortalInvites({ projectId }: { projectId: string }) {
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [lastUrl, setLastUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/projects/${projectId}/portal-invites`);
    if (!res.ok) return;
    const data = (await res.json()) as { invites: InviteRow[] };
    setInvites(data.invites);
  }, [projectId]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function sendInvite(sendEmail: boolean) {
    const trimmed = email.trim();
    if (!trimmed) return;
    setBusy(true);
    setMessage(null);
  setLastUrl(null);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}/portal-invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, sendEmail }),
      });
      const data = (await res.json()) as {
        error?: string;
        portalUrl?: string;
        emailSent?: boolean;
      };
      if (!res.ok) throw new Error(data.error ?? "Invite failed");
      setEmail("");
      setLastUrl(data.portalUrl ?? null);
      setMessage(
        sendEmail
          ? `Invite emailed to ${trimmed}.`
          : "Invite created — copy the link below if email is not configured locally.",
      );
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(inviteId: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}/portal-invites`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteId }),
      });
      if (!res.ok) throw new Error("Could not revoke");
      await load();
    } finally {
      setBusy(false);
    }
  }

  const active = invites.filter((i) => !i.revokedAt);

  return (
    <section className="space-y-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div>
        <h2 className="text-sm font-semibold">Client delivery portal</h2>
        <p className="mt-1 text-xs text-muted">
          Magic link (90 days) — read-only milestones. No admin login for the client.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <motion>
          <label className="text-[10px] font-semibold uppercase text-muted">Client email</label>
          <input
            type="email"
            className={`${ADMIN_INPUT} mt-1 w-full sm:min-w-[240px]`}
            value={email}
            disabled={busy}
            placeholder="client@company.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </motion>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !email.trim()}
            onClick={() => void sendInvite(true)}
            className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-accent)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Email invite
          </button>
          <button
            type="button"
            disabled={busy || !email.trim()}
            onClick={() => void sendInvite(false)}
            className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm font-medium hover:bg-[var(--admin-surface-hover)] disabled:opacity-50"
          >
            Copy link only
          </button>
        </div>
      </div>

      {message ? <p className="text-xs text-muted">{message}</p> : null}
      {lastUrl ? (
        <p className="break-all rounded-md bg-[var(--admin-surface-hover)] p-2 text-xs font-mono">
          {lastUrl}
        </p>
      ) : null}

      {active.length > 0 ? (
        <ul className="divide-y divide-[var(--admin-border)] text-sm">
          {active.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <p className="font-medium">{i.email}</p>
                <p className="text-xs text-muted">
                  {i.lastViewedAt ? "Opened" : "Not opened yet"} · expires{" "}
                  {new Date(i.expiresAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void revoke(i.id)}
                className="text-xs text-[var(--admin-warn)] hover:underline disabled:opacity-50"
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">No active invites.</p>
      )}
    </section>
  );
}

function motion({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0 flex-1">{children}</div>;
}