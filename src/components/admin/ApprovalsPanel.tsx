"use client";

import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { useToast } from "@/components/ToastProvider";
import type { GrowthOutreachItem } from "@/lib/growth/outreach-types";
import type { OperatorApproval } from "@/lib/ops/approvals";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import {
  ADMIN_BTN_GHOST,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
  ADMIN_PANEL_PAD,
} from "@/lib/ui/admin";
import Link from "next/link";
import { useCallback, useState } from "react";

function kindLabel(kind: string): string {
  if (kind === "outreach_send") return "Outreach";
  if (kind === "contract_send") return "Agreement";
  return kind;
}

function draftSender(body: string): string {
  if (/stackwise/i.test(body)) return "Stackwise";
  if (/daniel|teddy/i.test(body)) return "Daniel";
  return "Draft";
}

function OutreachRequest({
  approval,
  onDone,
}: {
  approval: OperatorApproval;
  onDone: () => void;
}) {
  const toast = useToast();
  const [items, setItems] = useState<GrowthOutreachItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Record<string, { subject: string; body: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/growth/outreach/runs/${approval.resourceKey}`);
      if (!res.ok) throw new Error("Could not load these drafts");
      const json = (await res.json()) as { items: GrowthOutreachItem[] };
      setItems(json.items ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [approval.resourceKey, toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  function draftText(item: GrowthOutreachItem) {
    return edits[item.id] ?? { subject: item.subjectLine, body: item.bodyText };
  }

  async function saveDraft(item: GrowthOutreachItem) {
    const next = draftText(item);
    setSavingId(item.id);
    try {
      const res = await fetch(`/api/admin/growth/outreach/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectLine: next.subject, bodyText: next.body }),
      });
      const json = (await res.json()) as { error?: string; item?: GrowthOutreachItem };
      if (!res.ok || !json.item) throw new Error(json.error ?? "Could not save the draft");
      setItems((prev) => prev.map((row) => (row.id === json.item!.id ? json.item! : row)));
      setEdits((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      toast.success("Draft saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSavingId(null);
    }
  }

  async function holdDraft(item: GrowthOutreachItem, restore = false) {
    setSavingId(item.id);
    try {
      const res = await fetch(`/api/admin/growth/outreach/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(restore ? { restore: true } : { hold: true }),
      });
      const json = (await res.json()) as { error?: string; item?: GrowthOutreachItem };
      if (!res.ok || !json.item) throw new Error(json.error ?? "Could not update the draft");
      setItems((prev) => prev.map((row) => (row.id === json.item!.id ? json.item! : row)));
      toast.success(restore ? "Put back in the send" : "Left out of this send");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the draft");
    } finally {
      setSavingId(null);
    }
  }

  async function decide(decision: "approve" | "deny") {
    const waiting = items.filter((item) => item.status === "awaiting_approval");
    if (decision === "approve") {
      if (waiting.length === 0) {
        toast.error("Nothing left to send");
        return;
      }
      if (!window.confirm(`Send ${waiting.length} email${waiting.length === 1 ? "" : "s"} now?`)) {
        return;
      }
    }
    setBusy(decision);
    try {
      if (decision === "approve") {
        for (const item of waiting) {
          if (!edits[item.id]) continue;
          const res = await fetch(`/api/admin/growth/outreach/items/${item.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              subjectLine: edits[item.id].subject,
              bodyText: edits[item.id].body,
            }),
          });
          const json = (await res.json()) as { error?: string };
          if (!res.ok) throw new Error(json.error ?? "Could not save a draft before sending");
        }
      }
      const res = await fetch(`/api/admin/approvals/${approval.id}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = (await res.json()) as { error?: string; detail?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not decide this request");
      toast.success(decision === "approve" ? json.detail ?? "Sent" : "Declined. Nothing was sent.");
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not decide this request");
    } finally {
      setBusy(null);
    }
  }

  const waiting = items.filter((item) => item.status === "awaiting_approval");
  const held = items.filter((item) => item.status === "held");

  return (
    <section className={ADMIN_PANEL_PAD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {approval.title.startsWith("Follow up") ? "Follow-up" : "Outreach"}
          </p>
          <h2 className="mt-1 text-base font-semibold text-foreground">{approval.title}</h2>
          <p className="mt-1 text-sm text-muted">
            Edit any letter, leave people out, then approve. Decline keeps every remaining draft unsent.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={ADMIN_BTN_GHOST}
            disabled={busy !== null}
            onClick={() => void decide("deny")}
          >
            {busy === "deny" ? "Declining…" : "Decline"}
          </button>
          <button
            type="button"
            className={ADMIN_BTN_PRIMARY}
            disabled={busy !== null || waiting.length === 0}
            onClick={() => void decide("approve")}
          >
            {busy === "approve" ? "Sending…" : `Approve and send ${waiting.length}`}
          </button>
        </div>
      </div>
      {loading ? (
        <p className="mt-4 text-sm text-muted">Loading drafts…</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {waiting.map((item) => {
            const draft = draftText(item);
            const dirty = draft.subject !== item.subjectLine || draft.body !== item.bodyText;
            return (
              <li key={item.id} className="rounded-lg border border-[var(--admin-border)] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium text-foreground">
                    {item.companyName || item.recipientName || "Lead"}
                  </p>
                  <p className="text-xs text-muted">
                    From {draftSender(draft.body)} · {item.recipientEmail}
                  </p>
                </div>
                <label className="mt-3 block text-xs text-muted" htmlFor={`subject-${item.id}`}>
                  Subject
                </label>
                <input
                  id={`subject-${item.id}`}
                  className={`${ADMIN_INPUT} mt-1`}
                  value={draft.subject}
                  onChange={(event) =>
                    setEdits((prev) => ({
                      ...prev,
                      [item.id]: { ...draftText(item), subject: event.target.value },
                    }))
                  }
                />
                <label className="mt-3 block text-xs text-muted" htmlFor={`body-${item.id}`}>
                  Letter
                </label>
                <textarea
                  id={`body-${item.id}`}
                  className={`${ADMIN_INPUT} mt-1 min-h-40 resize-y`}
                  value={draft.body}
                  onChange={(event) =>
                    setEdits((prev) => ({
                      ...prev,
                      [item.id]: { ...draftText(item), body: event.target.value },
                    }))
                  }
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={ADMIN_BTN_SECONDARY}
                    disabled={!dirty || savingId === item.id}
                    onClick={() => void saveDraft(item)}
                  >
                    {savingId === item.id ? "Saving…" : "Save"}
                  </button>
                  <button
                    type="button"
                    className={ADMIN_BTN_GHOST}
                    disabled={savingId === item.id}
                    onClick={() => void holdDraft(item)}
                  >
                    Leave out
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {held.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {held.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted"
            >
              <span>Left out: {item.companyName || item.recipientName || "Lead"}</span>
              <button
                type="button"
                className={ADMIN_BTN_GHOST}
                disabled={savingId === item.id}
                onClick={() => void holdDraft(item, true)}
              >
                Put back
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function AgreementRequest({
  approval,
  onDone,
}: {
  approval: OperatorApproval;
  onDone: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);

  async function decide(decision: "approve" | "deny") {
    if (decision === "approve" && !window.confirm("Send this agreement to the client?")) return;
    setBusy(decision);
    try {
      const res = await fetch(`/api/admin/approvals/${approval.id}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = (await res.json()) as { error?: string; detail?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not decide this request");
      toast.success(decision === "approve" ? json.detail ?? "Sent" : "Declined. Nothing was sent.");
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not decide this request");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={ADMIN_PANEL_PAD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Agreement</p>
          <h2 className="mt-1 text-base font-semibold text-foreground">{approval.title}</h2>
          <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-muted">
            {approval.summary}
          </p>
          <Link
            href={`/admin/contracts/${approval.resourceKey}`}
            className="mt-3 inline-block text-sm font-medium text-accent hover:underline"
          >
            Open the agreement
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={ADMIN_BTN_GHOST}
            disabled={busy !== null}
            onClick={() => void decide("deny")}
          >
            {busy === "deny" ? "Declining…" : "Decline"}
          </button>
          <button
            type="button"
            className={ADMIN_BTN_PRIMARY}
            disabled={busy !== null}
            onClick={() => void decide("approve")}
          >
            {busy === "approve" ? "Sending…" : "Approve and send"}
          </button>
        </div>
      </div>
    </section>
  );
}

export function ApprovalsPanel() {
  const toast = useToast();
  const [rows, setRows] = useState<OperatorApproval[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/approvals");
      if (!res.ok) throw new Error("Could not load approvals");
      const json = (await res.json()) as { approvals: OperatorApproval[] };
      setRows(json.approvals ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const pending = rows.filter((row) => row.status === "pending");
  const history = rows.filter((row) => row.status !== "pending");

  return (
    <div className="space-y-6">
      {loading && rows.length === 0 ? (
        <p className="text-sm text-muted">Loading approvals…</p>
      ) : null}
      {pending.length === 0 && !loading ? (
        <p className={`${ADMIN_PANEL_PAD} text-sm text-muted`}>
          Nothing is waiting. New outreach and agreements show up here before they go out.
        </p>
      ) : (
        pending.map((row) =>
          row.kind === "outreach_send" ? (
            <OutreachRequest key={row.id} approval={row} onDone={() => void load()} />
          ) : (
            <AgreementRequest key={row.id} approval={row} onDone={() => void load()} />
          ),
        )
      )}

      {history.length > 0 ? (
        <AdminDataTable
          rows={history}
          rowKey={(row) => row.id}
          searchPlaceholder="Search past approvals"
          onRefresh={load}
          defaultOrderBy="when"
          defaultOrder="desc"
          searchText={(row) => `${row.title} ${kindLabel(row.kind)} ${row.status} ${row.resultNote ?? ""} ${row.decidedVia ?? ""}`}
          columns={[
            {
              id: "when",
              label: "When",
              sortValue: (row) => row.createdAt,
              className: "text-muted",
              render: (row) => new Date(row.createdAt).toLocaleString(),
            },
            {
              id: "request",
              label: "Request",
              sortValue: (row) => row.title,
              render: (row) => (
                <>
                  <div className="font-medium text-foreground">{row.title}</div>
                  <div className="mt-1 text-xs text-muted">{kindLabel(row.kind)}</div>
                  {row.resultNote ? <div className="mt-1 text-xs text-muted">{row.resultNote}</div> : null}
                </>
              ),
            },
            {
              id: "status",
              label: "Status",
              sortValue: (row) => row.status,
              render: (row) => row.status,
            },
            {
              id: "via",
              label: "Via",
              sortValue: (row) => row.decidedVia || row.channels || "",
              className: "text-muted",
              render: (row) => row.decidedVia || row.channels || "—",
            },
          ]}
        />
      ) : null}
    </div>
  );
}
