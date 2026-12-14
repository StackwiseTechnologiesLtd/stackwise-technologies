"use client";

import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { AdminNavIcon } from "@/components/admin/AdminNavIcon";
import { AdminConfirmDialog } from "@/components/admin/AdminConfirmDialog";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { AdminMembersAccessMatrix } from "@/components/admin/members/AdminMembersAccessMatrix";
import { AdminMemberAvatar } from "@/components/admin/members/AdminMemberAvatar";
import {
  MemberAccessModal,
  type MemberAccessFormState,
} from "@/components/admin/members/MemberAccessModal";
import { useToast } from "@/components/ToastProvider";
import type { PortalMemberRow } from "@/lib/admin/members-directory";
import { scopeLabel, type PortalScopeGroup, type PortalScopeId } from "@/lib/admin/portal-scopes";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useMemo, useState } from "react";

const MEMBER_ROW_ICON_BTN =
  "inline-flex size-8 items-center justify-center rounded-md border border-[var(--admin-border)] text-muted transition-colors hover:bg-[var(--admin-nav-hover)] hover:text-foreground";

type AccountOption = { id: string; label: string };

type DirectoryPayload = {
  systemMembers: {
    email: string;
    label: string;
    role: string;
    avatarUrl: string;
  }[];
  owners: { email: string; avatarUrl: string }[];
  portalMembers: PortalMemberRow[];
  summary: string;
  accounts: AccountOption[];
  scopeGroups: PortalScopeGroup[];
};

type Filter = "all" | "owners" | "portal";
type Tab = "members" | "access";

const EMPTY_FORM: MemberAccessFormState = {
  email: "",
  label: "",
  avatarGender: "",
  scopes: [],
  instagramAccountId: "",
};

export function AdminMembersPanel() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("members");
  const [filter, setFilter] = useState<Filter>("all");
  const [directory, setDirectory] = useState<DirectoryPayload | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"invite" | "edit">("invite");
  const [form, setForm] = useState<MemberAccessFormState>(EMPTY_FORM);
  const [revokeEmail, setRevokeEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
    const system = (directory.systemMembers ?? []).map((s) => ({
      kind: "system" as const,
      email: s.email,
      label: s.label,
      avatarUrl: s.avatarUrl,
      systemRole: s.role,
      scopes: [] as PortalMemberRow["scopes"],
    }));
    const owners = directory.owners.map((o) => ({
      kind: "owner" as const,
      email: o.email,
      label: null as string | null,
      avatarUrl: o.avatarUrl,
      scopes: [] as PortalMemberRow["scopes"],
    }));
    const portal = directory.portalMembers.map((m) => ({
      kind: "portal" as const,
      email: m.email,
      label: m.label,
      avatarUrl: m.avatarUrl,
      scopes: m.scopes,
      member: m,
    }));
    let list = [...system, ...owners, ...portal];
    if (filter === "owners") list = list.filter((r) => r.kind === "owner");
    if (filter === "portal") list = list.filter((r) => r.kind === "portal");
    return list;
  }, [directory, filter]);

  function openInvite() {
    setModalMode("invite");
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(member: PortalMemberRow) {
    setModalMode("edit");
    setForm({
      email: member.email,
      label: member.label ?? "",
      avatarGender: member.avatarGender ?? "",
      scopes: [...member.scopes],
      instagramAccountId:
        member.instagramAccountId ?? member.instagram?.instagramAccountId ?? "",
    });
    setModalOpen(true);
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
          avatarGender: form.avatarGender || null,
          scopes: form.scopes,
          instagramAccountId: form.instagramAccountId || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast.success(modalMode === "edit" ? "Access updated" : "Member added");
      setModalOpen(false);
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

  const scopeGroups = directory?.scopeGroups ?? [];
  const accounts = directory?.accounts ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{directory?.summary ?? "Loading…"}</p>
        {tab === "members" ? (
          <AdminActionButton variant="primary" onClick={openInvite}>
            + Invite member
          </AdminActionButton>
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
          <MemberAccessModal
            open={modalOpen}
            mode={modalMode}
            form={form}
            scopeGroups={scopeGroups}
            accounts={accounts}
            busy={busy}
            onChange={setForm}
            onClose={() => {
              if (!busy) setModalOpen(false);
            }}
            onSave={() => void saveMember()}
          />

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

          <AdminDataTable
            rows={rows}
            rowKey={(row) => row.email}
            searchPlaceholder="Search by name or email"
            onRefresh={load}
            defaultOrderBy="member"
            minWidth="640px"
            empty="No matching people"
            searchText={(row) => `${row.email} ${row.label ?? ""}`}
            toolbar={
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
                    onClick={() => setFilter(id)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium ${
                      filter === id
                        ? "bg-[var(--admin-nav-active)] text-foreground"
                        : "text-muted hover:bg-[var(--admin-nav-hover)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
            columns={[
              {
                id: "avatar",
                label: "",
                className: "w-12 pr-0",
                render: (row) => (
                  <AdminMemberAvatar src={row.avatarUrl} email={row.email} />
                ),
              },
              {
                id: "member",
                label: "Member",
                sortValue: (row) => row.email,
                render: (row) => (
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{row.email}</p>
                    {row.label ? (
                      <p className="truncate text-xs text-muted">{row.label}</p>
                    ) : null}
                  </div>
                ),
              },
              {
                id: "role",
                label: "Role",
                sortValue: (row) => row.kind,
                className: "text-muted",
                render: (row) =>
                  row.kind === "system"
                    ? (row.systemRole ?? "Agent")
                    : row.kind === "owner"
                      ? "Owner"
                      : "Portal member",
              },
              {
                id: "access",
                label: "Access",
                render: (row) => (
                  <div className="flex flex-wrap gap-1">
                    {row.kind === "system" ? (
                      <span className="rounded-md bg-[color-mix(in_srgb,var(--accent)_18%,var(--admin-canvas))] px-2 py-0.5 text-xs text-foreground">
                        Slack &amp; automations
                      </span>
                    ) : row.kind === "owner" ? (
                      <span className="rounded-md bg-[var(--admin-nav-active)] px-2 py-0.5 text-xs">Full admin</span>
                    ) : (
                      row.scopes.map((scopeId) => scopeLabel(scopeId)).map((label) => (
                        <span key={label} className="rounded-md bg-[var(--admin-nav-active)] px-2 py-0.5 text-xs">
                          {label}
                        </span>
                      ))
                    )}
                  </div>
                ),
              },
              {
                id: "actions",
                label: "Actions",
                align: "right",
                render: (row) =>
                  row.kind === "portal" ? (
                    <span className="inline-flex justify-end gap-1.5">
                      <button
                        type="button"
                        className={`${MEMBER_ROW_ICON_BTN} hover:border-[color-mix(in_srgb,var(--accent)_35%,transparent)] hover:text-accent`}
                        aria-label={`Edit access for ${row.email}`}
                        title="Edit access"
                        onClick={() => openEdit(row.member)}
                      >
                        <AdminNavIcon name="edit" className="size-4" />
                      </button>
                      <button
                        type="button"
                        className={`${MEMBER_ROW_ICON_BTN} hover:border-[color-mix(in_srgb,var(--admin-danger)_40%,transparent)] hover:text-[var(--admin-danger)]`}
                        aria-label={`Remove access for ${row.email}`}
                        title="Remove access"
                        onClick={() => setRevokeEmail(row.email)}
                      >
                        <AdminNavIcon name="trash" className="size-4" />
                      </button>
                    </span>
                  ) : (
                    <span className="text-xs text-muted">{row.kind === "system" ? "—" : "Env"}</span>
                  ),
              },
            ]}
          />
        </>
      ) : null}
    </div>
  );
}