"use client";

import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { AdminConfirmDialog } from "@/components/admin/AdminConfirmDialog";
import { AdminMembersAccessMatrix } from "@/components/admin/members/AdminMembersAccessMatrix";
import { StackwiseSelect } from "@/components/stackwise";
import { TablePagination } from "@/components/admin/TablePagination";
import { useToast } from "@/components/ToastProvider";
import { ADMIN_INPUT } from "@/lib/ui/admin";
import type { PortalMemberRow } from "@/lib/admin/members-directory";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useMemo, useState } from "react";

const PAGE_SIZE = 10;

type AccountOption = { id: string; label: string };

type DirectoryPayload = {
  owners: { email: string }[];
  portalMembers: PortalMemberRow[];
  summary: string;
  accounts: AccountOption[];
};

type Filter = "all" | "owners" | "portal";

type Tab = "members" | "access";

export function AdminMembersPanel() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("members");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [directory, setDirectory] = useState<DirectoryPayload | null>(null);
  const [page, setPage] = useState(1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editEmail, setEditEmail] = useState<string | null>(null);
  const [revokeEmail, setRevokeEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    email: "",
    label: "",
    instagramEnabled: true,
    instagramAccountId: "",
    contentCalendarEnabled: false,
  });

  async function load() {
    const res = await fetch("/api/admin/members");
    if (!res.ok) return;
    const data = (await res.json()) as DirectoryPayload;
    setDirectory(data);
  }

  useDeferredEffect(() => {
    void load();
  }, []);

  const rows = useMemo(() => {
    if (!directory) return [];
    const q = search.trim().toLowerCase();
    const owners = directory.owners.map((o) => ({
      kind: "owner" as const,
      email: o.email,
      label: null as string | null,
      instagram: null as PortalMemberRow["instagram"],
      contentCalendar: null as PortalMemberRow["contentCalendar"],
    }));
    const portal = directory.portalMembers.map((m) => ({
      kind: "portal" as const,
      ...m,
    }));
    let list = [...owners, ...portal];
    if (filter === "owners") list = list.filter((r) => r.kind === "owner");
    if (filter === "portal") list = list.filter((r) => r.kind === "portal");
    if (q) {
      list = list.filter(
        (r) =>
          r.email.toLowerCase().includes(q) ||
          (r.label?.toLowerCase().includes(q) ?? false),
      );
    }
    return list;
  }, [directory, filter, search]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [page, rows]);

  function openInvite() {
    setEditEmail(null);
    setForm({
      email: "",
      label: "",
      instagramEnabled: true,
      instagramAccountId: "",
      contentCalendarEnabled: false,
    });
    setInviteOpen(true);
  }

  function openEdit(member: PortalMemberRow) {
    setEditEmail(member.email);
    setForm({
      email: member.email,
      label: member.label ?? "",
      instagramEnabled: Boolean(member.instagram),
      instagramAccountId: member.instagram?.instagramAccountId ?? "",
      contentCalendarEnabled: Boolean(member.contentCalendar),
    });
    setInviteOpen(true);
  }

  async function saveMember() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          label: form.label || null,
          instagramEnabled: form.instagramEnabled,
          instagramAccountId: form.instagramAccountId || null,
          contentCalendarEnabled: form.contentCalendarEnabled,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast.success(editEmail ? "Access updated" : "Member added");
      setInviteOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  async function confirmRevoke() {
    if (!revokeEmail) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/admin/members?email=${encodeURIComponent(revokeEmail)}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Remove failed");
      toast.success("Portal access removed");
      setRevokeEmail(null);
      await load();
    } catch {
      toast.error("Could not remove");
    } finally {
      setBusy(false);
    }
  }

  const accounts = directory?.accounts ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{directory?.summary ?? "Loading…"}</p>
        {tab === "members" ? (
          <AdminActionButton onClick={openInvite}>+ Invite member</AdminActionButton>
        ) : null}
      </div>

      <nav
        className="-mx-1 flex gap-1 overflow-x-auto border-b border-[var(--admin-border)] pb-px scrollbar-none"
        aria-label="Members sections"
      >
        {(
          [
            ["members", "Members"],
            ["access", "Roles & access"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`shrink-0 rounded-t-md border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === id
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:border-[var(--admin-border)] hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "access" ? <AdminMembersAccessMatrix /> : null}

      {tab === "members" ? (
        <>
          <AdminConfirmDialog
            open={revokeEmail !== null}
            title={revokeEmail ? `Remove all portal access for ${revokeEmail}?` : ""}
            description="They can no longer sign in unless you invite them again. Owner emails are unaffected."
            confirmLabel="Remove access"
            destructive
            busy={busy}
            onClose={() => {
              if (!busy) setRevokeEmail(null);
            }}
            onConfirm={() => void confirmRevoke()}
          />

          {inviteOpen ? (
            <section className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)] p-5 sm:p-6">
              <h2 className="text-base font-semibold">
                {editEmail ? "Edit portal access" : "Invite member"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                We whitelist the email — no invite email is sent. They use{" "}
                <strong>/admin/login</strong> with that address and a one-time code.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm sm:col-span-2">
                  Work email
                  <input
                    className={`mt-1 ${ADMIN_INPUT}`}
                    value={form.email}
                    disabled={Boolean(editEmail)}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  />
                </label>
                <label className="text-sm sm:col-span-2">
                  Label
                  <input
                    className={`mt-1 ${ADMIN_INPUT}`}
                    value={form.label}
                    onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                    placeholder="Optional"
                  />
                </label>
                <fieldset className="sm:col-span-2 space-y-2 rounded-lg border border-[var(--admin-border)] p-3">
                  <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                    Portal access
                  </legend>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.instagramEnabled}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, instagramEnabled: e.target.checked }))
                      }
                    />
                    Instagram DM
                  </label>
                  {form.instagramEnabled ? (
                    <StackwiseSelect
                      aria-label="Instagram account scope"
                      value={form.instagramAccountId}
                      onChange={(v) => setForm((f) => ({ ...f, instagramAccountId: v }))}
                      options={[
                        { value: "", label: "All connected accounts" },
                        ...accounts.map((a) => ({ value: a.id, label: a.label })),
                      ]}
                    />
                  ) : null}
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.contentCalendarEnabled}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, contentCalendarEnabled: e.target.checked }))
                      }
                    />
                    Content calendar
                  </label>
                </fieldset>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <AdminActionButton busy={busy} onClick={() => void saveMember()}>
                  Save
                </AdminActionButton>
                <button
                  type="button"
                  className="text-sm text-muted underline"
                  onClick={() => setInviteOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </section>
          ) : null}

          <section className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)] p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="search"
                placeholder="Search by name or email"
                className={`${ADMIN_INPUT} max-w-md`}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["all", "All"],
                    ["owners", "Owners"],
                    ["portal", "Portal members"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setFilter(id);
                      setPage(1);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      filter === id
                        ? "bg-[var(--admin-nav-active)] text-foreground"
                        : "text-muted hover:bg-[var(--admin-nav-hover)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="pb-2 pr-3">Member</th>
                    <th className="pb-2 pr-3">Role</th>
                    <th className="pb-2 pr-3">Access</th>
                    <th className="pb-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-muted">
                        No matching people
                      </td>
                    </tr>
                  ) : (
                    paged.map((row) => (
                      <tr key={row.email} className="border-t border-[var(--admin-border)]">
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-foreground">{row.email}</p>
                          {row.label ? (
                            <p className="text-xs text-muted">{row.label}</p>
                          ) : null}
                        </td>
                        <td className="py-2.5 pr-3 capitalize text-muted">
                          {row.kind === "owner" ? "Owner" : "Portal member"}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex flex-wrap gap-1">
                            {row.kind === "owner" ? (
                              <span className="rounded-md bg-[var(--admin-nav-active)] px-2 py-0.5 text-xs">
                                Full admin
                              </span>
                            ) : null}
                            {row.instagram ? (
                              <span className="rounded-md bg-[var(--admin-nav-active)] px-2 py-0.5 text-xs">
                                Instagram
                                {row.instagram.instagramAccountId ? " (scoped)" : ""}
                              </span>
                            ) : null}
                            {row.contentCalendar ? (
                              <span className="rounded-md bg-[var(--admin-nav-active)] px-2 py-0.5 text-xs">
                                Content calendar
                              </span>
                            ) : null}
                            {row.kind === "portal" && !row.instagram && !row.contentCalendar ? (
                              <span className="text-xs text-muted">—</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-2.5 text-right">
                          {row.kind === "portal" ? (
                            <span className="inline-flex gap-2">
                              <button
                                type="button"
                                className="text-xs text-accent underline"
                                onClick={() =>
                                  openEdit({
                                    email: row.email,
                                    label: row.label,
                                    instagram: row.instagram,
                                    contentCalendar: row.contentCalendar,
                                  })
                                }
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="text-xs text-red-300 underline"
                                onClick={() => setRevokeEmail(row.email)}
                              >
                                Remove
                              </button>
                            </span>
                          ) : (
                            <span className="text-xs text-muted">Env</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {rows.length > PAGE_SIZE ? (
              <div className="mt-4">
                <TablePagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalItems={rows.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}