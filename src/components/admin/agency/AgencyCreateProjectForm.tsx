"use client";

import { ADMIN_BTN_PRIMARY, ADMIN_INPUT } from "@/lib/ui/admin";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AgencyCreateProjectForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, clientName }),
      });
      const data = (await res.json()) as { project?: { id: string }; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not create project");
      const id = data.project?.id;
      if (!id) throw new Error("Create failed");
      router.push(`/admin/projects/${id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className={ADMIN_BTN_PRIMARY}
        onClick={() => setOpen(true)}
      >
        New project
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex flex-col gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="min-w-0 flex-1 sm:min-w-[12rem]">
        <label className="text-[10px] font-semibold uppercase text-muted">Project</label>
        <input
          className={`${ADMIN_INPUT} mt-1 w-full`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Acme portal rebuild"
          required
          disabled={busy}
        />
      </div>
      <div className="min-w-0 flex-1 sm:min-w-[10rem]">
        <label className="text-[10px] font-semibold uppercase text-muted">Client</label>
        <input
          className={`${ADMIN_INPUT} mt-1 w-full`}
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          placeholder="Acme Corp"
          required
          disabled={busy}
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={ADMIN_BTN_PRIMARY}>
          {busy ? "Creating…" : "Create"}
        </button>
        <button
          type="button"
          className="rounded-md border border-[var(--admin-border)] px-3 py-2 text-sm"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>
      {error ? <p className="w-full text-sm text-red-500">{error}</p> : null}
      <p className="w-full text-xs text-muted">
        For CRM deals, you can still start a project from a won opportunity. Use this for referral
        or direct outreach wins.
      </p>
    </form>
  );
}