"use client";

import { useToast } from "@/components/ToastProvider";
import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { StackwiseSelect } from "@/components/stackwise";
import type {
  GrowthOutreachItem,
  GrowthOutreachRun,
  OutreachResponseStatus,
  OutreachTotals,
} from "@/lib/growth/outreach-types";
import { outreachResponseStatuses } from "@/lib/growth/outreach-types";
import {
  ADMIN_BTN_GHOST,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
  ADMIN_PANEL_PAD,
} from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useCallback, useState } from "react";

function draftSender(body: string): string {
  if (/stackwise/i.test(body)) return "Stackwise";
  if (/daniel|teddy/i.test(body)) return "Daniel";
  return "Draft";
}

function outreachStatusLabel(status: string): string {
  if (status === "duplicate_skipped") return "duplicate skipped";
  if (status === "sending") return "sending…";
  return status.replaceAll("_", " ");
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-black/30 px-4 py-3">
      <div className="text-2xl font-semibold tabular-nums text-foreground">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}

export function GrowthOutreachPanel() {
  const toast = useToast();
  const [runs, setRuns] = useState<GrowthOutreachRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [runItems, setRunItems] = useState<GrowthOutreachItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [edits, setEdits] = useState<Record<string, { subject: string; body: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/growth/outreach/runs");
      if (!res.ok) throw new Error("Could not load outreach runs");
      const json = (await res.json()) as { runs: GrowthOutreachRun[] };
      setRuns(json.runs);
      if (!selectedId && json.runs[0]) {
        const waiting = json.runs.find((run) => run.status === "awaiting_approval");
        setSelectedId(waiting?.id ?? json.runs[0].id);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [selectedId, toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const loadRunItems = useCallback(
    async (runId: string | null) => {
      if (!runId) {
        setRunItems([]);
        return;
      }
      setItemsLoading(true);
      try {
        const res = await fetch(`/api/admin/growth/outreach/runs/${runId}`);
        if (!res.ok) throw new Error("Could not load run items");
        const json = (await res.json()) as { items: GrowthOutreachItem[] };
        setRunItems(json.items ?? []);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Load items failed");
        setRunItems([]);
      } finally {
        setItemsLoading(false);
      }
    },
    [toast],
  );

  useDeferredEffect(() => {
    void loadRunItems(selectedId);
  }, [selectedId, loadRunItems]);

  function draftText(item: GrowthOutreachItem): { subject: string; body: string } {
    return edits[item.id] ?? { subject: item.subjectLine, body: item.bodyText };
  }

  function editDraft(item: GrowthOutreachItem, patch: Partial<{ subject: string; body: string }>) {
    const current = draftText(item);
    setEdits((prev) => ({ ...prev, [item.id]: { ...current, ...patch } }));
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
      setRunItems((prev) => prev.map((row) => (row.id === json.item!.id ? json.item! : row)));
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
      setRunItems((prev) => prev.map((row) => (row.id === json.item!.id ? json.item! : row)));
      toast.success(restore ? "Put back in the send" : "Left out of this send");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not hold the draft");
    } finally {
      setSavingId(null);
    }
  }

  async function approveSend() {
    if (!selectedId) return;

    const waiting = runItems.filter(
      (item) => item.status === "awaiting_approval",
    );
    if (waiting.length === 0) return;

    const confirmed = await toast.confirm({
      title: "Approve and send?",
      message: `You're about to send ${waiting.length} email${waiting.length === 1 ? "" : "s"}. This action cannot be undone.`,
      confirmText: "Approve and send",
      cancelText: "Cancel",
      variant: "default",
    });

    if (!confirmed) return;

    setApproving(true);
    try {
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

      const res = await fetch(`/api/admin/growth/outreach/runs/${selectedId}/approve`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string; detail?: string };
      if (!res.ok) throw new Error(json.error ?? "Send failed");

      toast.success(json.detail ?? "Sent");
      setEdits({});
      await load();
      await loadRunItems(selectedId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Send failed");
    } finally {
      setApproving(false);
    }
  }

  async function markResponse(
    itemId: string,
    responseStatus: OutreachResponseStatus,
  ) {
    try {
      const res = await fetch(`/api/admin/growth/outreach/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responseStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Update failed");
      setRunItems((prev) =>
        prev.map((item) => (item.id === itemId ? (json.item as GrowthOutreachItem) : item)),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  }

  const latest = runs[0];
  const totals: OutreachTotals = latest?.totals ?? {
    processed: 0,
    sent: 0,
    no_email: 0,
    invalid_email: 0,
    failed: 0,
    used_ai: 0,
  };

  async function startRun() {
    setRunning(true);
    try {
      const res = await fetch("/api/admin/growth/outreach/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 200, send: true, leadSource: "firecrawl" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Run failed");
      toast.success(
        `Outreach complete — ${json.run.totals.sent} sent, ${json.run.totals.invalid_email ?? 0} invalid, ${json.run.totals.no_email} no email`,
      );
      setSelectedId(json.run.id);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Run failed");
    } finally {
      setRunning(false);
    }
  }

  const exportBase = selectedId
    ? `/api/admin/growth/outreach/runs/${selectedId}?format=`
    : null;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[var(--admin-panel-inset)] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div>
            <h3 className="text-base font-semibold tracking-tight">Campaign</h3>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Generates a personalized message per lead, wraps it in the Stackwise email template, and
              queues them for an approve link in email or Slack before anything is sent. Each address is
              syntax-checked and verified for a domain MX record; invalid addresses are logged, not sent.
              Sent messages are listed below so you can mark reply status later. Set{" "}
              <code className="text-foreground">GROWTH_OUTREACH_SEND=0</code> to draft only, or{" "}
              <code className="text-foreground">GROWTH_OUTREACH_SEND=immediate</code> to send with no ask.{" "}
              <strong className="font-medium text-foreground">firecrawl</strong> leads (and{" "}
              <code className="text-foreground">GROWTH_OUTREACH_SKIP_SCORE=1</code>) skip the minimum
              fit score for AI tailoring.
            </p>
          </div>
          <AdminActionButton busy={running} busyLabel="Running…" onClick={() => void startRun()}>
            Run outreach
          </AdminActionButton>
        </div>

        {latest ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <StatCard label="Processed" value={totals.processed} />
            <StatCard label="Sent" value={totals.sent} />
            <StatCard label="Invalid email" value={totals.invalid_email ?? 0} />
            <StatCard label="No email (draft)" value={totals.no_email} />
            <StatCard label="Failed" value={totals.failed} />
            <StatCard label="AI tailored" value={totals.used_ai} />
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">No runs yet. Start a campaign or run the CLI below.</p>
        )}

        {exportBase ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              className="inline-flex items-center rounded-md border border-line bg-black/40 px-3 py-2 text-sm font-medium text-foreground hover:bg-black/60"
              href={`${exportBase}csv`}
            >
              Download CSV
            </a>
            <a
              className="inline-flex items-center rounded-md border border-line bg-black/40 px-3 py-2 text-sm font-medium text-foreground hover:bg-black/60"
              href={`${exportBase}md`}
            >
              Download Markdown report
            </a>
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-line bg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold tracking-tight">Run history</h3>
          <AdminActionButton busy={loading} busyLabel="Refreshing…" onClick={() => void load()}>
            Refresh
          </AdminActionButton>
        </div>
        <ul className="mt-4 space-y-2">
          {runs.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                onClick={() => setSelectedId(run.id)}
                className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors ${selectedId === run.id
                    ? "border-brand/50 bg-brand/10"
                    : "border-line bg-black/30 hover:bg-black/40"
                  }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted">{run.id.slice(0, 8)}…</span>
                  <span className="text-xs text-muted">{new Date(run.startedAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 text-foreground">
                  {run.totals.sent} sent · {run.totals.no_email} no email · {run.totals.processed}{" "}
                  total
                </p>
              </button>
            </li>
          ))}
          {!loading && runs.length === 0 ? (
            <li className="text-sm text-muted">No history.</li>
          ) : null}
        </ul>
        <p className="mt-4 text-xs text-muted">
          CLI (writes <code className="text-foreground">exports/growth-outreach-report-*.md</code>
          ): <code className="text-foreground">npm run growth:outreach</code>
        </p>
      </section>

      {selectedId && runItems.some((item) => item.status === "awaiting_approval" || item.status === "held") ? (
        <section className={ADMIN_PANEL_PAD}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-foreground">Ready to send</h3>
              <p className="mt-1 max-w-2xl text-sm text-muted">
                Read each letter, change it, and leave anyone out. Approve sends only the ones still in this list.
              </p>
            </div>
            <button
              type="button"
              className={ADMIN_BTN_PRIMARY}
              disabled={approving || !runItems.some((item) => item.status === "awaiting_approval")}
              onClick={() => void approveSend()}
            >
              {approving
                ? "Sending…"
                : `Approve and send ${runItems.filter((item) => item.status === "awaiting_approval").length}`}
            </button>
          </div>
          <ul className="mt-6 space-y-4">
            {runItems
              .filter((item) => item.status === "awaiting_approval")
              .map((item) => {
                const draft = draftText(item);
                const dirty =
                  draft.subject !== item.subjectLine || draft.body !== item.bodyText;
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
                      onChange={(event) => editDraft(item, { subject: event.target.value })}
                    />
                    <label className="mt-3 block text-xs text-muted" htmlFor={`body-${item.id}`}>
                      Letter
                    </label>
                    <textarea
                      id={`body-${item.id}`}
                      className={`${ADMIN_INPUT} mt-1 min-h-40 resize-y`}
                      value={draft.body}
                      onChange={(event) => editDraft(item, { body: event.target.value })}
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
          {runItems.some((item) => item.status === "held") ? (
            <ul className="mt-4 space-y-2">
              {runItems
                .filter((item) => item.status === "held")
                .map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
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
      ) : null}

      {selectedId ? (
        <section className="rounded-xl border border-line bg-panel p-5 sm:p-6">
          <h3 className="text-base font-semibold tracking-tight">Sent &amp; tracked</h3>
          <p className="mt-1 text-sm text-muted">
            Mark whether each recipient replied after a campaign run. Validation failures show as invalid
            email in run totals, not here.
          </p>
          {itemsLoading ? (
            <p className="mt-4 text-sm text-muted">Loading items…</p>
          ) : (
            <ul className="mt-4 max-h-[28rem] space-y-2 overflow-y-auto">
              {runItems
                .filter((item) => item.status === "sent")
                .map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-line bg-black/30 px-4 py-3 text-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">
                          {item.recipientName ?? item.companyName ?? "Lead"}
                        </p>
                        <p className="text-xs text-muted">
                          {item.recipientEmail ?? "—"} · {outreachStatusLabel(item.status)}
                          {item.sentAt ? ` · ${new Date(item.sentAt).toLocaleString()}` : ""}
                        </p>
                        <p className="mt-1 line-clamp-1 text-xs text-muted">{item.subjectLine}</p>
                      </div>
                      <div className="flex min-w-[9rem] items-center gap-2 text-xs">
                        <span className="shrink-0 text-muted">Reply</span>
                        <StackwiseSelect<OutreachResponseStatus>
                          aria-label="Outreach reply status"
                          value={item.responseStatus}
                          onChange={(v) => void markResponse(item.id, v)}
                          options={outreachResponseStatuses.map((s) => ({
                            value: s,
                            label: s.replaceAll("_", " "),
                          }))}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              {runItems
                .filter((item) => item.status === "duplicate_skipped")
                .map((item) => (
                  <li
                    key={`dup-${item.id}`}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm"
                  >
                    <p className="font-medium text-foreground">
                      {item.recipientName ?? item.companyName ?? "Lead"} — duplicate skipped
                    </p>
                    <p className="text-xs text-muted">
                      {item.recipientEmail ?? "—"} · {item.errorMessage ?? "Already sent recently"}
                    </p>
                  </li>
                ))}
              {!itemsLoading && runItems.length === 0 ? (
                <li className="text-sm text-muted">No items in this run.</li>
              ) : null}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
