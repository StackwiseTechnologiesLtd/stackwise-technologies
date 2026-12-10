"use client";

import { approvalKindLabel, approvalStatusLabel } from "@/components/admin/ApprovalsPanel";
import { useToast } from "@/components/ToastProvider";
import { formatDate } from "@/lib/format-datetime";
import type { GrowthOutreachItem } from "@/lib/growth/outreach-types";
import type { OperatorApproval } from "@/lib/ops/approvals";
import type { PendingQuestion } from "@/lib/ops/slack-intent";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { ADMIN_BTN_GHOST, ADMIN_BTN_PRIMARY, ADMIN_INPUT } from "@/lib/ui/admin";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";

type Turn = { role: "you" | "marc"; text: string };

function when(iso: string | null): string {
  if (!iso) return "—";
  const value = Date.parse(iso);
  return Number.isNaN(value) ? "—" : formatDate(value);
}

const PROMPTS = ["What's waiting?", "What should I check before I decide?"];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-2 py-1.5 text-sm">
      <dt className="text-muted">{label}</dt>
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
  const [chatOpen, setChatOpen] = useState(true);
  const [pending, setPending] = useState<PendingQuestion>(null);

  const load = useCallback(async () => {
    if (approval.kind !== "outreach_send") return;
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
    const noun = approval.kind === "contract_send" ? "this agreement" : `${waiting.length || "these"} email${waiting.length === 1 ? "" : "s"}`;
    if (decision === "approve" && !window.confirm(`Send ${noun} now?`)) return;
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

  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[36rem] flex-col overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-canvas)]">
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
          className={`ml-auto rounded-lg border px-2.5 py-1 text-sm ${chatOpen ? "border-[var(--admin-border)] bg-[var(--admin-nav-active)]" : "border-[var(--admin-border)] text-muted hover:text-foreground"}`}
          aria-pressed={chatOpen}
          onClick={() => setChatOpen((open) => !open)}
        >
          Ask Marc
        </button>
      </header>
      <div className={`grid min-h-0 flex-1 ${chatOpen ? "xl:grid-cols-[20rem_minmax(0,1fr)_22rem]" : "xl:grid-cols-[20rem_minmax(0,1fr)]"}`}>
      <aside className="overflow-auto border-b border-[var(--admin-border)] p-4 xl:border-r xl:border-b-0">
        <h1 className="text-lg font-medium leading-snug">{approval.title}</h1>
        <p className="mt-1 text-xs text-muted">
          {approvalKindLabel(approval)} · {when(approval.createdAt)}
        </p>
        {pendingDecision ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={ADMIN_BTN_GHOST} disabled={busy !== null} onClick={() => void decide("deny")}>
              {busy === "deny" ? "Declining…" : "Decline"}
            </button>
            <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy !== null} onClick={() => void decide("approve")}>
              {busy === "approve" ? "Sending…" : "Approve and send"}
            </button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">{approvalStatusLabel(approval.status)}</p>
        )}
        <h2 className="mt-6 text-xs text-muted">Request</h2>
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

      <section className="flex min-h-[24rem] min-w-0 flex-col">
        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
          <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
            <p className="flex items-center gap-2 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-sky-300" />
              Summary
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{approval.summary}</p>
          </article>
          {approval.kind === "outreach_send" && !loading
            ? waiting.map((item) => {
                const text = draftText(item);
                const dirty = text.subject !== item.subjectLine || text.body !== item.bodyText;
                const who = item.companyName || item.recipientName || "Lead";
                return (
                  <article key={item.id} className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium">{who}</p>
                      <p className="text-xs text-muted">{item.recipientEmail}</p>
                    </div>
                    {pendingDecision ? (
                      <>
                        <label className="mt-3 block text-xs text-muted" htmlFor={`subject-${item.id}`}>
                          Subject
                        </label>
                        <input
                          id={`subject-${item.id}`}
                          className={`${ADMIN_INPUT} mt-1`}
                          value={text.subject}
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
                          className={`${ADMIN_INPUT} mt-1 min-h-36 resize-y`}
                          value={text.body}
                          onChange={(event) =>
                            setEdits((prev) => ({
                              ...prev,
                              [item.id]: { ...draftText(item), body: event.target.value },
                            }))
                          }
                        />
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" className={ADMIN_BTN_GHOST} disabled={!dirty || savingId === item.id} onClick={() => void saveDraft(item)}>
                            {savingId === item.id ? "Saving…" : "Save"}
                          </button>
                          <button type="button" className={ADMIN_BTN_GHOST} disabled={savingId === item.id} onClick={() => void holdDraft(item)}>
                            Leave out
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="mt-2 text-sm font-medium">{item.subjectLine}</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{item.bodyText}</p>
                      </>
                    )}
                  </article>
                );
              })
            : null}
          {pendingDecision
            ? held.map((item) => (
                <article key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--admin-border)] px-4 py-3 text-sm text-muted">
                  <span>Left out: {item.companyName || item.recipientName || "Lead"}</span>
                  <button type="button" className={ADMIN_BTN_GHOST} disabled={savingId === item.id} onClick={() => void holdDraft(item, true)}>
                    Put back
                  </button>
                </article>
              ))
            : null}
        </div>
      </section>
      {chatOpen ? (
        <aside className="flex min-h-[24rem] flex-col border-t border-[var(--admin-border)] xl:min-h-0 xl:border-t-0 xl:border-l">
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
