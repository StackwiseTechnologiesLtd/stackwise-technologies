"use client";

import { ADMIN_BTN_PRIMARY, ADMIN_INPUT } from "@/lib/ui/admin";
import type { PendingQuestion } from "@/lib/ops/slack-intent";
import Link from "next/link";
import { useMemo, useState } from "react";

type Turn = { role: "you" | "marc"; text: string };
type Thread = { id: string; title: string; turns: Turn[]; asked: PendingQuestion };

const STARTS = [
  "Find companies whose enquiry form drops people",
  "Draft outreach for the newest leads",
  "Who hasn't replied yet?",
  "What can you do?",
];

const ACTIONS = [
  { label: "Find leads", prompt: "Find new leads" },
  { label: "Draft outreach", prompt: "Run outreach" },
  { label: "Follow-ups", prompt: "What follow-ups are due?" },
  { label: "Check integrations", prompt: "Check integrations" },
];

const CONNECTIONS = [
  {
    href: "/admin/growth/discover",
    name: "Web search",
    detail: "Find companies with one friction and a real email.",
    gate: "He can use this",
  },
  {
    href: "/admin/growth/outreach",
    name: "Email",
    detail: "Outreach and follow-ups stay as drafts until you send them.",
    gate: "Asks first",
  },
  {
    href: "/admin/approvals",
    name: "Approvals",
    detail: "The same yes or no Marc asks for in Slack.",
    gate: "Asks first",
  },
  {
    href: "/admin/contracts",
    name: "Agreements",
    detail: "A finished agreement does not go to the client on its own.",
    gate: "Asks first",
  },
  {
    href: "/admin/growth/connect",
    name: "Huginn",
    detail: "Webhook leads. He can check them. He does not change the feed.",
    gate: "Check only",
  },
  {
    href: "/admin/growth/jobs",
    name: "Jobs",
    detail: "Job posts already in the inbox from freehire and LinkedIn.",
    gate: "Check only",
  },
  {
    href: "/admin/instagram",
    name: "Instagram",
    detail: "See whether DMs are connected. He does not reply yet.",
    gate: "Check only",
  },
  {
    href: "/admin/crm",
    name: "CRM",
    detail: "Leads that come in land on the pipeline.",
    gate: "Check only",
  },
  {
    href: "/admin/content-calendar",
    name: "Content calendar",
    detail: "What is due to publish. The morning brief still comes by email.",
    gate: "Check only",
  },
  {
    href: "/admin/overview",
    name: "Overview",
    detail: "Pipeline, invoices, and what needs a person today.",
    gate: "The dashboard",
  },
];

function greetingName(email: string): string {
  const local = email.split("@")[0] ?? "";
  const bit = local.split(/[.+_-]/)[0];
  if (!bit) return "there";
  return bit.charAt(0).toUpperCase() + bit.slice(1).toLowerCase();
}

function MarcText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*\n]+\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("*") && part.endsWith("*") ? (
          <strong key={index} className="font-semibold">
            {part.slice(1, -1)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function dayPart(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export function AdminHome({ email }: { email: string }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [previous, setPrevious] = useState<Thread[]>([]);
  const [query, setQuery] = useState("");

  const connections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CONNECTIONS;
    return CONNECTIONS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.detail.toLowerCase().includes(q),
    );
  }, [query]);

  function archiveCurrent() {
    if (!thread || thread.turns.length === 0) return;
    setPrevious((rows) => [thread, ...rows.filter((row) => row.id !== thread.id)].slice(0, 8));
  }

  function openThread(next: Thread) {
    setPrevious((rows) => {
      const archived =
        thread && thread.turns.length > 0 && thread.id !== next.id ? [thread] : [];
      return [...archived, ...rows.filter((row) => row.id !== next.id && row.id !== thread?.id)].slice(
        0,
        8,
      );
    });
    setThread(next);
    setError(null);
  }

  function startNew() {
    archiveCurrent();
    setThread(null);
    setDraft("");
    setError(null);
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError(null);
    setDraft("");
    const base = thread ?? {
      id: crypto.randomUUID(),
      title: clean,
      turns: [],
      asked: null,
    };
    const pending = base.asked;
    const withYou: Thread = {
      ...base,
      title: base.turns.length === 0 ? clean : base.title,
      turns: [...base.turns, { role: "you", text: clean }],
    };
    setThread(withYou);
    try {
      const res = await fetch("/api/admin/marc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, pending }),
      });
      const json = (await res.json()) as {
        error?: string;
        text?: string;
        follow?: string | null;
        asked?: PendingQuestion;
      };
      if (!res.ok || !json.text) throw new Error(json.error ?? "Marc could not do that");
      const turns = [...withYou.turns, { role: "marc" as const, text: json.text }];
      if (json.follow) turns.push({ role: "marc", text: json.follow });
      setThread({ ...withYou, turns, asked: json.asked ?? null });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Marc could not do that");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pb-16">
      <header className="pt-4 text-center sm:pt-8">
        <div className="mx-auto mb-5 text-accent" aria-hidden>
          <svg viewBox="0 0 24 24" className="mx-auto size-7" fill="currentColor">
            <path d="M11 2h2v7.1l5-5 1.4 1.4-5 5H22v2h-7.6l5 5-1.4 1.4-5-5V22h-2v-7.6l-5 5-1.4-1.4 5-5H2v-2h7.1l-5-5L5.5 4.1l5 5V2z" />
          </svg>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Good {dayPart()}, {greetingName(email)}
        </h1>
        <p className="mt-2 text-sm text-muted">I'm Marc. Where should we start?</p>
      </header>

      <form
        className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)]"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <label htmlFor="marc-prompt" className="sr-only">
          Tell Marc what to do
        </label>
        <textarea
          id="marc-prompt"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send(draft);
            }
          }}
          rows={3}
          placeholder="Example: Find three companies whose enquiry form drops people, and draft the emails"
          className="w-full resize-y bg-transparent px-4 py-4 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted/80"
        />
        <div className="flex items-center justify-between gap-3 border-t border-[var(--admin-border)] px-3 py-2">
          <p className="text-xs text-muted">Email and agreements wait until you approve them.</p>
          <button type="submit" className={ADMIN_BTN_PRIMARY} disabled={busy || !draft.trim()}>
            {busy ? "Working…" : "Send"}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap justify-center gap-2">
        {ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            className="min-h-10 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm text-foreground hover:bg-[var(--admin-surface-hover)]"
            onClick={() => void send(action.prompt)}
            disabled={busy}
          >
            {action.label}
          </button>
        ))}
        <Link
          href="/admin/approvals"
          className="inline-flex min-h-10 items-center rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm text-foreground hover:bg-[var(--admin-surface-hover)]"
        >
          Open approvals
        </Link>
      </div>

      {error ? (
        <p className="text-center text-sm text-[var(--admin-danger)]" role="alert">
          {error}
        </p>
      ) : null}

      {thread && thread.turns.length > 0 ? (
        <section className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-4 sm:px-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-foreground">This chat</h2>
            <button type="button" className="text-xs text-muted hover:text-foreground" onClick={startNew}>
              New chat
            </button>
          </div>
          <ol className="space-y-4">
            {thread.turns.map((turn, index) => (
              <li key={`${turn.role}-${index}`} className="text-sm leading-relaxed">
                <p className="text-xs text-muted">{turn.role === "you" ? "You" : "Marc"}</p>
                <p className="mt-1 whitespace-pre-wrap text-foreground">
                  <MarcText text={turn.text} />
                </p>
              </li>
            ))}
          </ol>
          {busy ? <p className="mt-4 text-sm text-muted">Marc is working on that.</p> : null}
        </section>
      ) : null}

      <section>
        <h2 className="text-sm font-semibold text-foreground">
          {previous.length > 0 ? "Previous chats" : "Start here"}
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {previous.length > 0
            ? previous.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => openThread(item)}
                    className="h-full w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-left text-sm text-foreground hover:bg-[var(--admin-surface-hover)]"
                  >
                    <span className="line-clamp-3">{item.title}</span>
                  </button>
                </li>
              ))
            : STARTS.map((prompt) => (
                <li key={prompt}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(prompt);
                      document.getElementById("marc-prompt")?.focus();
                    }}
                    className="h-full w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-left text-sm leading-relaxed text-foreground hover:bg-[var(--admin-surface-hover)]"
                  >
                    {prompt}
                  </button>
                </li>
              ))}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-foreground">Connections</h2>
          <label className="sr-only" htmlFor="connection-search">
            Search connections
          </label>
          <input
            id="connection-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className={`${ADMIN_INPUT} w-full sm:w-56`}
          />
        </div>
        {connections.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing matches that.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {connections.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block h-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 hover:bg-[var(--admin-surface-hover)]"
                >
                  <p className="text-sm font-semibold text-foreground">{item.name}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.detail}</p>
                  <p className="mt-3 text-xs text-muted">{item.gate}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
