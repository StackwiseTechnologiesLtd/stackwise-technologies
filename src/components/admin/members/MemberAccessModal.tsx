"use client";

import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { StackwiseSelect } from "@/components/stackwise";
import { ADMIN_INPUT } from "@/lib/ui/admin";
import type { PortalScopeGroup } from "@/lib/admin/portal-scopes";
import type { PortalScopeId } from "@/lib/admin/portal-scopes";
import { ADMIN_MEMBER_ROLE_PRESETS } from "@/lib/admin/admin-role-presets";
import { PORTAL_SCOPE_INSTAGRAM } from "@/lib/admin/portal-scopes";
import { useEffect } from "react";

export type MemberAccessFormState = {
  email: string;
  label: string;
  avatarGender: "" | "feminine" | "masculine";
  scopes: PortalScopeId[];
  instagramAccountId: string;
};

type AccountOption = { id: string; label: string };

export function MemberAccessModal({
  open,
  mode,
  form,
  scopeGroups,
  accounts,
  busy,
  onChange,
  onClose,
  onSave,
}: {
  open: boolean;
  mode: "invite" | "edit";
  form: MemberAccessFormState;
  scopeGroups: PortalScopeGroup[];
  accounts: AccountOption[];
  busy: boolean;
  onChange: (next: MemberAccessFormState) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const instagramOn = form.scopes.includes(PORTAL_SCOPE_INSTAGRAM);

  function toggleScope(id: PortalScopeId, checked: boolean) {
    const scopes = checked
      ? [...form.scopes, id]
      : form.scopes.filter((s) => s !== id);
    onChange({ ...form, scopes });
  }

  function toggleGroup(group: PortalScopeGroup, selectAll: boolean) {
    const ids = group.scopes.map((s) => s.id);
    if (selectAll) {
      const merged = new Set([...form.scopes, ...ids]);
      onChange({ ...form, scopes: [...merged] });
    } else {
      onChange({
        ...form,
        scopes: form.scopes.filter((s) => !ids.includes(s)),
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={() => {
          if (!busy) onClose();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-access-title"
        className="relative flex max-h-[min(92dvh,840px)] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl sm:rounded-2xl"
        style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
      >
        <header className="shrink-0 border-b border-[var(--admin-border)] px-5 py-4">
          <h2 id="member-access-title" className="text-base font-semibold text-foreground">
            {mode === "invite" ? "Invite member" : "Edit access"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Choose what this person can open after OTP sign-in at{" "}
            <span className="font-medium text-foreground">/admin/login</span>. Members
            management stays owners-only.
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2">
              <span className="font-medium text-foreground">Work email</span>
              <input
                className={`mt-1.5 ${ADMIN_INPUT}`}
                type="email"
                value={form.email}
                disabled={mode === "edit"}
                onChange={(e) => onChange({ ...form, email: e.target.value })}
                placeholder="teammate@company.com"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-foreground">Display name</span>
              <input
                className={`mt-1.5 ${ADMIN_INPUT}`}
                value={form.label}
                onChange={(e) => onChange({ ...form, label: e.target.value })}
                placeholder="Avatar seed — e.g. Nora"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-foreground">Avatar gender</span>
              <StackwiseSelect
                aria-label="Avatar gender"
                className="mt-1.5"
                value={form.avatarGender}
                onChange={(v) =>
                  onChange({
                    ...form,
                    avatarGender: v as MemberAccessFormState["avatarGender"],
                  })
                }
                options={[
                  { value: "", label: "Any" },
                  { value: "feminine", label: "Feminine" },
                  { value: "masculine", label: "Masculine" },
                ]}
              />
            </label>
          </div>

          <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-canvas)] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Quick role presets
            </p>
            <p className="mt-1 text-xs text-muted">
              Fills portal scopes below — owners stay on{" "}
              <code className="text-[11px]">ADMIN_EMAILS</code>.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ADMIN_MEMBER_ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="rounded-md border border-[var(--admin-border)] px-2.5 py-1 text-xs hover:border-white/25"
                  onClick={() =>
                    onChange({
                      ...form,
                      scopes: [...preset.scopes],
                    })
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Software access
            </p>
            {scopeGroups.map((group) => {
              const groupIds = group.scopes.map((s) => s.id);
              const allOn = groupIds.every((id) => form.scopes.includes(id));
              const someOn = groupIds.some((id) => form.scopes.includes(id));
              return (
                <fieldset
                  key={group.id}
                  className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-canvas)] p-4"
                >
                  <p className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-foreground">
                    {group.label}
                    <button
                      type="button"
                      className="text-xs font-medium text-accent underline"
                      onClick={() => toggleGroup(group, !allOn)}
                    >
                      {allOn ? "Clear section" : someOn ? "Select all in section" : "Select all"}
                    </button>
                  </p>
                  <ul className="mt-3 space-y-3">
                    {group.scopes.map((scope) => (
                      <li key={scope.id}>
                        <label className="flex cursor-pointer gap-3">
                          <input
                            type="checkbox"
                            className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
                            checked={form.scopes.includes(scope.id)}
                            onChange={(e) => toggleScope(scope.id, e.target.checked)}
                          />
                          <span>
                            <span className="block text-sm font-medium text-foreground">
                              {scope.label}
                            </span>
                            <span className="block text-xs text-muted">{scope.description}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              );
            })}
          </div>

          {instagramOn ? (
            <div>
              <p className="text-sm font-medium text-foreground">Instagram account scope</p>
              <StackwiseSelect
                aria-label="Instagram account scope"
                className="mt-1.5"
                value={form.instagramAccountId}
                onChange={(v) => onChange({ ...form, instagramAccountId: v })}
                options={[
                  { value: "", label: "All connected accounts" },
                  ...accounts.map((a) => ({ value: a.id, label: a.label })),
                ]}
              />
            </div>
          ) : null}
        </div>

        <footer className="flex shrink-0 flex-wrap gap-2 border-t border-[var(--admin-border)] px-5 py-4">
          <AdminActionButton
            variant="primary"
            busy={busy}
            busyLabel="Saving…"
            disabled={!form.email.trim() || form.scopes.length === 0}
            onClick={onSave}
          >
            Save access
          </AdminActionButton>
          <button
            type="button"
            className="text-sm text-muted underline"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
        </footer>
      </div>
    </div>
  );
}