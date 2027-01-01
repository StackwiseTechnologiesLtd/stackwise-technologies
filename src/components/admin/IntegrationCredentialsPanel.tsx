"use client";

import { useToast } from "@/components/ToastProvider";
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
  ADMIN_PANEL_PAD,
} from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useCallback, useState } from "react";

type CredentialRow = {
  id: string;
  provider: string;
  kind: string;
  label: string;
  status: string;
  expiryState: string;
  daysToExpiry: number | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
};

const KINDS = ["api_key", "oauth", "session_cookie", "basic", "custom"];

/**
 * Credentials store admin: list metadata, add/replace (write-only secret),
 * revoke. Secrets are never fetched back.
 */
export function IntegrationCredentialsPanel() {
  const toast = useToast();
  const [rows, setRows] = useState<CredentialRow[]>([]);
  const [provider, setProvider] = useState("");
  const [kind, setKind] = useState("api_key");
  const [label, setLabel] = useState("");
  const [secret, setSecret] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/integrations/credentials");
      if (!res.ok) throw new Error("Could not load credentials");
      const data = (await res.json()) as { credentials: CredentialRow[] };
      setRows(data.credentials);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    }
  }, [toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/integrations/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          kind,
          label: label || undefined,
          secret,
          expiresAt: expiresAt || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setSecret("");
      toast.success("Credential saved");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function revoke(id: string) {
    try {
      const res = await fetch(`/api/admin/integrations/credentials/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Revoke failed");
      toast.success("Credential revoked");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Revoke failed");
    }
  }

  return (
    <section className={`${ADMIN_PANEL_PAD} mt-6`}>
      <h2 className="text-sm font-semibold">Credentials store</h2>
      <p className="mt-1 text-xs text-muted">
        Third-party keys, tokens and session cookies, encrypted in the
        database instead of env vars. Secrets are write-only.
      </p>

      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          No stored credentials yet — env fallback is in use.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm"
            >
              <span className="font-medium">{row.provider}</span>
              <span className="text-muted">
                {row.kind} · {row.label}
              </span>
              <span
                className={
                  row.status === "active" && row.expiryState !== "expired"
                    ? "text-emerald-500"
                    : "text-amber-500"
                }
              >
                {row.status}
                {row.daysToExpiry !== null
                  ? ` · expires in ${row.daysToExpiry}d`
                  : ""}
              </span>
              {row.status !== "revoked" ? (
                <button
                  type="button"
                  className={`${ADMIN_BTN_SECONDARY} ml-auto text-xs`}
                  onClick={() => void revoke(row.id)}
                >
                  Revoke
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <input
          className={ADMIN_INPUT}
          placeholder="Provider (e.g. cal-com)"
          value={provider}
          onChange={(event) => setProvider(event.target.value)}
        />
        <select
          className={ADMIN_INPUT}
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          aria-label="Kind"
        >
          {KINDS.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <input
          className={ADMIN_INPUT}
          placeholder="Label (default)"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
        <input
          className={ADMIN_INPUT}
          type="password"
          placeholder="Secret (key / token / cookie header)"
          value={secret}
          onChange={(event) => setSecret(event.target.value)}
          autoComplete="off"
        />
        <input
          className={ADMIN_INPUT}
          type="date"
          aria-label="Expiry date"
          value={expiresAt}
          onChange={(event) => setExpiresAt(event.target.value)}
        />
        <button
          type="button"
          className={`${ADMIN_BTN_PRIMARY} justify-center`}
          disabled={saving || !provider.trim() || !secret.trim()}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : "Save credential"}
        </button>
      </div>
    </section>
  );
}
