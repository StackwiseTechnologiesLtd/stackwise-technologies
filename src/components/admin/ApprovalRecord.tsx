"use client";

import { approvalKindLabel, approvalStatusLabel } from "@/components/admin/ApprovalsPanel";
import { useToast } from "@/components/ToastProvider";
import { formatDate } from "@/lib/format-datetime";
import type { GrowthOutreachItem } from "@/lib/growth/outreach-types";
import type { OperatorApproval } from "@/lib/ops/approvals";
import type { PendingQuestion } from "@/lib/ops/slack-intent";
import { ADMIN_BTN_GHOST, ADMIN_BTN_PRIMARY } from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";

type Turn = { role: "you" | "marc"; text: string };

function when(iso: string | null): string {
  if (!iso) return "—";
  const value = Date.parse(iso);
  return Number.isNaN(value) ? "—" : formatDate(value);
}

function ago(iso: string): string {
  const value = Date.parse(iso);
  if (Number.isNaN(value)) return "";
  const hours = Math.round((Date.now() - value) / 36e5);
  if (hours < 1) return "just now";
  if (hours < 48) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d`;
  return formatDate(value);
}

const PROMPTS = ["What's waiting?", "What should I check before I decide?"];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-0.5 py-2 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start sm:gap-2 sm:py-1.5">
      <dt className="text-xs text-muted sm:text-sm">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function screenNote(approval: OperatorApproval, items: GrowthOutreachItem[]): string {
  const letters = items
    .filter((item) => item.status === "awaiting_approval")
    .slice(0, 8)
    .map((item) => `${item.companyName || item.recipientName || "Lead"} — ${item.subjectLine}`)
    .join("; ");
  return [
    "The operator has one approval open.",
    `Title: ${approval.title}`,
    `Status: ${approval.status}`,
    `Kind: ${approval.kind}`,
    `Summary: ${approval.summary.slice(0, 700)}`,
    letters ? `Letters still in this send: ${letters}` : "",
    "Answer about this request. Do not claim a send happened.",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 1500);
}

export function ApprovalRecord({
  approval,
  previousId,
  nextId,
}: {
  approval: OperatorApproval;
  previousId: string | null;
  nextId: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<GrowthOutreachItem[]>([]);
  const [loading, setLoading] = useState(approval.kind === "outreach_send");
  const [edits, setEdits] = useState<Record<string, { subject: string; body: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(true);
  const [pending, setPending] = useState<PendingQuestion>(null);

  const load = useCallback(async () => {
    if (approval.kind !== "outreach_send") return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/growth/outreach/runs/${approval.resourceKey}`);
      if (!res.ok) throw new Error("Could not load these drafts");
      const json = (await res.json()) as { items: GrowthOutreachItem[] };
      const next = json.items ?? [];
      setItems(next);
      setSelectedId((current) => current ?? next.find((item) => item.status === "awaiting_approval")?.id ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [approval.kind, approval.resourceKey, toast]);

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
    if (decision === "approve" && approval.kind === "outreach_send" && waiting.length === 0) {
      toast.error("Nothing left to send");
      return;
    }
    if (decision === "approve") {
      const noun =
        approval.kind === "contract_send"
          ? "this agreement"
          : `${waiting.length} email${waiting.length === 1 ? "" : "s"}`;

      const confirmed = await toast.confirm({
        title: "Approve and send?",
        message: `You're about to send ${noun}. This action cannot be undone.`,
        confirmText: "Approve and send",
        cancelText: "Cancel",
        variant: "default",
      });

      if (!confirmed) return;
    }
    setBusy(decision);
    try {
      if (decision === "approve" && approval.kind === "outreach_send") {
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
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not decide this request");
    } finally {
      setBusy(null);
    }
  }

  async function askMarc(text: string) {
    const message = text.trim();
    if (!message || asking) return;
    setDraft("");
    setTurns((prev) => [...prev, { role: "you", text: message }]);
    setAsking(true);
    try {
      const res = await fetch("/api/admin/marc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message, pending, context: screenNote(approval, items) }),
      });
      const json = (await res.json()) as { error?: string; text?: string; asked?: PendingQuestion; follow?: string | null };
      if (!res.ok) throw new Error(json.error ?? "Marc could not answer");
      const reply = [json.text, json.follow].filter(Boolean).join("\n\n");
      setTurns((prev) => [...prev, { role: "marc", text: reply || "Marc had nothing to add." }]);
      setPending(json.asked ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Marc could not answer");
    } finally {
      setAsking(false);
    }
  }

  const pendingDecision = approval.status === "pending";
  const waiting = items.filter((item) => item.status === "awaiting_approval");
  const held = items.filter((item) => item.status === "held");

  const dot =
    approval.status === "pending"
      ? "bg-amber-300"
      : approval.status === "approved"
        ? "bg-emerald-300"
        : approval.status === "failed"
          ? "bg-red-300"
          : "bg-stone-400";
  const selected = waiting.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-[var(--admin-border)] bg-[var(--admin-canvas)] max-lg:max-h-none lg:h-[calc(100dvh-7.5rem)] lg:min-h-[36rem]">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--admin-border)] px-3">
        <Link href="/admin/approvals" aria-label="Close" className="rounded-md px-2 py-1 text-sm text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground">
          ×
        </Link>
        {previousId ? (
          <Link href={`/admin/approvals/${previousId}`} aria-label="Previous approval" className="rounded-md px-2 py-1 text-sm text-muted hover:bg-[var(--admin-surface-hover)]">
            ‹
          </Link>
        ) : (
          <span className="px-2 text-sm text-muted/40">‹</span>
        )}
        {nextId ? (
          <Link href={`/admin/approvals/${nextId}`} aria-label="Next approval" className="rounded-md px-2 py-1 text-sm text-muted hover:bg-[var(--admin-surface-hover)]">
            ›
          </Link>
        ) : (
          <span className="px-2 text-sm text-muted/40">›</span>
        )}
        <p className="min-w-0 truncate text-sm text-muted">
          <Link href="/admin/approvals" className="hover:text-foreground">
            Approvals
          </Link>
          <span className="px-1.5">/</span>
          <span className="text-foreground">{approval.title}</span>
        </p>
        <button
          type="button"
          className={`ml-auto inline-flex min-h-10 touch-manipulation items-center gap-1.5 rounded-md border px-2.5 text-sm ${chatOpen ? "border-[var(--admin-border)] bg-[var(--admin-nav-active)] text-foreground" : "border-[var(--admin-border)] text-muted hover:text-foreground"}`}
          aria-pressed={chatOpen}
          onClick={() => setChatOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 1 1 18 0Z" />
          </svg>
          Ask Marc
        </button>
      </header>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[18.5rem_minmax(0,1fr)]">
        <aside className="overflow-auto border-b border-[var(--admin-border)] px-4 py-4 lg:border-r lg:border-b-0">
          <h1 className="text-[15px] font-medium leading-snug">{approval.title}</h1>
          <p className="mt-1 text-xs text-muted">
            {approvalKindLabel(approval)} · {when(approval.createdAt)}
            {pendingDecision ? <span className="text-amber-200"> · Waiting on you</span> : null}
          </p>
          {pendingDecision ? (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center rounded-md bg-white px-3 text-sm font-medium text-black disabled:opacity-60 sm:w-auto"
                disabled={busy !== null}
                onClick={() => void decide("approve")}
              >
                {busy === "approve" ? "Sending…" : "Approve and send"}
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center rounded-md border border-[var(--admin-border)] px-3 text-sm text-muted hover:text-foreground disabled:opacity-60 sm:w-auto"
                disabled={busy !== null}
                onClick={() => void decide("deny")}
              >
                {busy === "deny" ? "Declining…" : "Decline"}
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">{approvalStatusLabel(approval.status)}</p>
          )}
          <h2 className="mt-5 text-xs text-muted">Request</h2>
          <dl className="mt-1">
            <Field label="Status">
              <span className="inline-flex items-center gap-1.5">
                <span className={`size-1.5 rounded-full ${dot}`} />
                {approvalStatusLabel(approval.status)}
              </span>
            </Field>
            <Field label="Kind">{approvalKindLabel(approval)}</Field>
            <Field label="Asked">{when(approval.createdAt)}</Field>
            <Field label="Expires">{when(approval.expiresAt)}</Field>
            <Field label="Decided">{when(approval.decidedAt)}</Field>
            <Field label="Via">{approval.decidedVia || approval.channels || "—"}</Field>
          </dl>
          {approval.kind === "contract_send" ? (
            <Link href={`/admin/contracts/${approval.resourceKey}`} className="mt-4 inline-block text-sm hover:underline">
              Open the agreement
            </Link>
          ) : (
            <p className="mt-4 text-sm text-muted">
              {loading
                ? "Loading letters…"
                : pendingDecision
                  ? `${waiting.length} letter${waiting.length === 1 ? "" : "s"} still in this send`
                  : "This request is closed. Nothing here will send."}
            </p>
          )}
          {approval.resultNote ? <p className="mt-3 text-sm text-muted">{approval.resultNote}</p> : null}
          {approval.errorMessage ? <p className="mt-3 text-sm text-red-300">{approval.errorMessage}</p> : null}
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col">
          <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
            <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-xs text-muted"
                aria-expanded={summaryOpen}
                onClick={() => setSummaryOpen((open) => !open)}
              >
                <span className="size-1.5 rounded-full bg-sky-300" />
                Summary
                <span className="ml-auto">{summaryOpen ? "▾" : "▸"}</span>
              </button>
              {summaryOpen ? <p className="whitespace-pre-wrap px-4 pb-4 text-sm leading-relaxed">{approval.summary}</p> : null}
            </article>
            {approval.kind === "contract_send" ? (
              <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-sm">
                <p>This agreement is ready to email.</p>
                <Link href={`/admin/contracts/${approval.resourceKey}`} className="mt-2 inline-block hover:underline">
                  Open the agreement
                </Link>
              </article>
            ) : null}
            {loading ? <p className="text-sm text-muted">Loading letters…</p> : null}
            {waiting.map((item) => {
              const who = item.companyName || item.recipientName || "Lead";
              const active = item.id === selected?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex w-full gap-3 rounded-lg border p-3 text-left ${active ? "border-white/25 bg-[var(--admin-surface)]" : "border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-white/15"
                    }`}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs">{who.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium">{who}</span>
                      <span className="shrink-0 text-xs text-muted">{ago(item.createdAt)}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{item.subjectLine}</span>
                    <span className="mt-1 line-clamp-3 block text-sm leading-relaxed text-muted">{item.bodyText}</span>
                  </span>
                </button>
              );
            })}
            {pendingDecision
              ? held.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-1 text-sm text-muted">
                  <span>Left out · {item.companyName || item.recipientName || "Lead"}</span>
                  <button type="button" className={ADMIN_BTN_GHOST} disabled={savingId === item.id} onClick={() => void holdDraft(item, true)}>
                    Put back
                  </button>
                </div>
              ))
              : null}
          </div>
          {pendingDecision && selected ? (
            <form
              className="shrink-0 border-t border-[var(--admin-border)] p-3"
              onSubmit={(event) => {
                event.preventDefault();
                void saveDraft(selected);
              }}
            >
              <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <div className="flex items-center gap-2 border-b border-[var(--admin-border)] px-3 py-2 text-xs text-muted">
                  <span>Letter</span>
                  <span className="truncate text-foreground">{selected.companyName || selected.recipientName || "Lead"}</span>
                  <span className="ml-auto truncate">{selected.recipientEmail}</span>
                </div>
                <label className="sr-only" htmlFor="letter-subject">Subject</label>
                <input
                  id="letter-subject"
                  className="w-full border-b border-[var(--admin-border)] bg-transparent px-3 py-2 text-sm outline-none"
                  value={draftText(selected).subject}
                  onChange={(event) =>
                    setEdits((prev) => ({
                      ...prev,
                      [selected.id]: { ...draftText(selected), subject: event.target.value },
                    }))
                  }
                />
                <label className="sr-only" htmlFor="letter-body">Letter</label>
                <textarea
                  id="letter-body"
                  rows={3}
                  className="max-h-24 min-h-16 w-full resize-none overflow-y-auto bg-transparent px-3 py-2 text-sm leading-relaxed outline-none"
                  value={draftText(selected).body}
                  onChange={(event) =>
                    setEdits((prev) => ({
                      ...prev,
                      [selected.id]: { ...draftText(selected), body: event.target.value },
                    }))
                  }
                />
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <button type="button" className={ADMIN_BTN_GHOST} disabled={savingId === selected.id} onClick={() => void holdDraft(selected)}>
                    Leave out
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-white px-3 py-1 text-sm font-medium text-black disabled:opacity-40"
                    disabled={
                      savingId === selected.id ||
                      (draftText(selected).subject === selected.subjectLine && draftText(selected).body === selected.bodyText)
                    }
                  >
                    {savingId === selected.id ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>
            </form>
          ) : null}
        </section>
        {chatOpen ? (
          <aside className="absolute inset-0 z-20 flex flex-col border-l border-[var(--admin-border)] bg-[var(--admin-canvas)] shadow-2xl sm:inset-y-0 sm:left-auto sm:w-full sm:max-w-[24rem]">
            <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--admin-border)] px-3">
              <p className="truncate text-sm text-muted">
                Marc <span className="px-1">/</span> <span className="text-foreground">This request</span>
              </p>
              <button type="button" aria-label="Close chat" className="rounded-md px-2 py-1 text-sm text-muted hover:text-foreground" onClick={() => setChatOpen(false)}>
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {turns.length === 0 && !asking ? (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <p className="text-base font-medium">Ask Marc</p>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                    Ask about this request. Decline and Approve and send stay on the left.
                  </p>
                  <div className="mt-4 flex w-full flex-col gap-1">
                    {PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="rounded-md px-2 py-1.5 text-left text-sm hover:bg-[var(--admin-surface-hover)]"
                        onClick={() => setDraft(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <ol className="space-y-3 p-4">
                  {turns.map((turn, index) => (
                    <li key={`${turn.role}-${index}`} className="text-sm leading-relaxed">
                      <p className="text-xs text-muted">{turn.role === "marc" ? "Marc" : "You"}</p>
                      <p className="mt-1 whitespace-pre-wrap">{turn.text}</p>
                    </li>
                  ))}
                  {asking ? <li className="text-sm text-muted">Marc is reading this request…</li> : null}
                </ol>
              )}
            </div>
            <form
              className="border-t border-[var(--admin-border)] p-3"
              onSubmit={(event) => {
                event.preventDefault();
                void askMarc(draft);
              }}
            >
              <label htmlFor="approval-marc-prompt" className="sr-only">
                Ask about this request
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id="approval-marc-prompt"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void askMarc(draft);
                    }
                  }}
                  rows={2}
                  placeholder="Ask about this request"
                  className="marc-prompt min-h-11 w-full resize-none bg-transparent text-sm leading-[22px] outline-none placeholder:text-muted"
                />
                <button type="submit" aria-label="Send message" className={ADMIN_BTN_PRIMARY} disabled={asking || !draft.trim()}>
                  Send
                </button>
              </div>
            </form>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
