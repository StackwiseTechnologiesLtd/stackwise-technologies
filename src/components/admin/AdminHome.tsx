"use client";

import type { PendingQuestion } from "@/lib/ops/slack-intent";
import Link from "next/link";
import { useId, useMemo, useState } from "react";

type Turn = { role: "you" | "marc"; text: string };
type Thread = { id: string; title: string; turns: Turn[]; asked: PendingQuestion };

const STARTS = [
  "Find companies whose enquiry form drops people",
  "Draft outreach for the newest leads",
  "Who hasn't replied yet?",
  "What can you do?",
];

const SKILLS = [
  { label: "Find leads", prompt: "Find new leads" },
  { label: "Draft outreach", prompt: "Run outreach" },
  { label: "Follow-ups", prompt: "What follow-ups are due?" },
  { label: "Check integrations", prompt: "Check integrations" },
];

const ACTIONS = [
  { label: "Find leads", prompt: "Find new leads", icon: "user" as const },
  { label: "What's waiting", prompt: "What's waiting?", icon: "doc" as const },
  { label: "Email a lead", prompt: "Run outreach", icon: "mail" as const },
  { label: "Follow-ups", prompt: "What follow-ups are due?", icon: "clock" as const },
];

type AppCard = {
  href: string;
  name: string;
  detail: string;
  essential?: boolean;
  mark: "slack" | "paystack" | "instagram" | "linkedin" | "x" | "firecrawl" | "huginn" | "freehire";
};

const APPS: AppCard[] = [
  {
    href: "/admin/growth/settings",
    name: "Slack",
    detail: "Marc’s morning note, and the yes or no before a client email goes out.",
    essential: true,
    mark: "slack",
  },
  {
    href: "/admin/payment-links",
    name: "Paystack",
    detail: "Payment links, subscriptions, and the money that has actually cleared.",
    essential: true,
    mark: "paystack",
  },
  {
    href: "/admin/instagram",
    name: "Instagram",
    detail: "Comment and DM delivery through Meta. Marc can see it. He does not reply yet.",
    mark: "instagram",
  },
  {
    href: "/admin/growth/linkedin",
    name: "LinkedIn",
    detail: "Harvested conversations and job posts already in the pipeline.",
    mark: "linkedin",
  },
  {
    href: "/admin/growth/inbox",
    name: "X",
    detail: "Posts and hiring replies pulled into the inbox.",
    mark: "x",
  },
  {
    href: "/admin/growth/discover",
    name: "Firecrawl",
    detail: "The web search Marc uses when he looks for a company to write to.",
    mark: "firecrawl",
  },
  {
    href: "/admin/growth/connect",
    name: "Huginn",
    detail: "Webhook leads from the agents you run beside this admin.",
    mark: "huginn",
  },
  {
    href: "/admin/growth/jobs",
    name: "freehire",
    detail: "Job posts ingested into the jobs inbox.",
    mark: "freehire",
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

function Spark({ className = "size-7" }: { className?: string }) {
  const raw = useId();
  const id = `spark-${raw.replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="28" y2="30">
          <stop offset="0" stopColor="#f9a8d4" />
          <stop offset="0.28" stopColor="#fb7185" />
          <stop offset="0.55" stopColor="#fdba74" />
          <stop offset="0.78" stopColor="#fde047" />
          <stop offset="1" stopColor="#c4b5fd" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M14.2 1.2h3.6l.4 8.2 6.4-5.2 2.5 2.5-5.2 6.4 8.2.4v3.6l-8.2.4 5.2 6.4-2.5 2.5-6.4-5.2-.4 8.2h-3.6l-.4-8.2-6.4 5.2-2.5-2.5 5.2-6.4-8.2-.4V13l8.2-.4-5.2-6.4 2.5-2.5 6.4 5.2.4-8.2z"
      />
    </svg>
  );
}

function MiniSpark() {
  return <Spark className="size-4 shrink-0" />;
}

function ToolIcon({ name }: { name: "user" | "doc" | "mail" | "clock" }) {
  const common = "size-3.5";
  if (name === "user") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <circle cx="12" cy="10" r="2.2" />
        <path d="M8.5 16.5c.8-1.4 2-2.1 3.5-2.1s2.7.7 3.5 2.1" />
      </svg>
    );
  }
  if (name === "doc") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
        <path d="M14 3v5h5M8 13h8M8 17h5" />
      </svg>
    );
  }
  if (name === "mail") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v5l3 2" />
    </svg>
  );
}

function AppMark({ mark }: { mark: AppCard["mark"] }) {
  const box = "grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold text-white";
  if (mark === "slack") {
    return (
      <span className={`${box} bg-[#4A154B]`} aria-hidden>
        <svg viewBox="0 0 24 24" className="size-6">
          <path fill="#E01E5A" d="M6 15a2 2 0 1 1-2-2h2v2z" />
          <path fill="#E01E5A" d="M7 15a2 2 0 0 1 2-2h2v6a2 2 0 1 1-4 0v-4z" />
          <path fill="#36C5F0" d="M9 6a2 2 0 1 1 2-2v2H9z" />
          <path fill="#36C5F0" d="M9 7a2 2 0 0 1 2 2v2H5a2 2 0 1 1 0-4h4z" />
          <path fill="#2EB67D" d="M18 9a2 2 0 1 1 2 2h-2V9z" />
          <path fill="#2EB67D" d="M17 9a2 2 0 0 1-2 2H13V5a2 2 0 1 1 4 0v4z" />
          <path fill="#ECB22E" d="M15 18a2 2 0 1 1-2 2v-2h2z" />
          <path fill="#ECB22E" d="M15 17a2 2 0 0 1-2-2v-2h6a2 2 0 1 1 0 4h-4z" />
        </svg>
      </span>
    );
  }
  if (mark === "paystack") {
    return <span className={`${box} bg-[#00C3F7] text-[#041E37]`}>P</span>;
  }
  if (mark === "instagram") {
    return (
      <span
        className={box}
        style={{ background: "linear-gradient(135deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="white" strokeWidth="1.8">
          <rect x="4" y="4" width="16" height="16" rx="5" />
          <circle cx="12" cy="12" r="3.5" />
          <circle cx="17.2" cy="6.8" r="0.8" fill="white" stroke="none" />
        </svg>
      </span>
    );
  }
  if (mark === "linkedin") {
    return <span className={`${box} bg-[#0A66C2] text-[13px]`}>in</span>;
  }
  if (mark === "x") {
    return <span className={`${box} bg-black text-white ring-1 ring-white/15`}>𝕏</span>;
  }
  if (mark === "firecrawl") {
    return <span className={`${box} bg-[#f97316]`}>F</span>;
  }
  if (mark === "huginn") {
    return <span className={`${box} bg-[#7c3aed]`}>H</span>;
  }
  return <span className={`${box} bg-[#16a34a]`}>fh</span>;
}

export function AdminHome({ email }: { email: string }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [previous, setPrevious] = useState<Thread[]>([]);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatsOpen, setChatsOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [listening, setListening] = useState(false);

  const apps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? APPS.filter(
          (item) =>
            item.name.toLowerCase().includes(q) || item.detail.toLowerCase().includes(q),
        )
      : APPS;
    return appsOpen || q ? matched : matched.slice(0, 4);
  }, [appsOpen, query]);

  const chatCards =
    previous.length > 0
      ? previous
      : STARTS.map((title) => ({ id: title, title, turns: [] as Turn[], asked: null as PendingQuestion }));
  const visibleChats = chatsOpen ? chatCards : chatCards.slice(0, 4);

  function archiveCurrent() {
    if (!thread || thread.turns.length === 0) return;
    setPrevious((rows) => [thread, ...rows.filter((row) => row.id !== thread.id)].slice(0, 8));
  }

  function openThread(next: Thread) {
    if (next.turns.length === 0) {
      setDraft(next.title);
      document.getElementById("marc-prompt")?.focus();
      return;
    }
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

  function mention(name: string) {
    setDraft((current) => `${current.trim()} @${name} `.trimStart());
    setMentionsOpen(false);
    document.getElementById("marc-prompt")?.focus();
  }

  function listen() {
    const host = window as Window & {
      SpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
      };
    };
    const Ctor = host.SpeechRecognition ?? host.webkitSpeechRecognition;
    if (!Ctor) {
      setError("This browser has no speech input.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript ?? "";
      if (said) setDraft((current) => `${current} ${said}`.trim());
    };
    rec.onend = () => setListening(false);
    setListening(true);
    setError(null);
    rec.start();
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError(null);
    setDraft("");
    setSkillsOpen(false);
    setMentionsOpen(false);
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

  const iconBtn =
    "grid size-8 place-items-center rounded-full text-[#a3a3a3] hover:bg-white/5 hover:text-white";

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col pb-16 text-white">
      <header className="pt-6 text-center sm:pt-10">
        <Spark />
        <h1 className="mt-5 font-serif text-[2.65rem] font-medium leading-none tracking-tight text-white">
          Good {dayPart()}, {greetingName(email)}
        </h1>
        <p className="mt-3 text-[15px] text-[#8d8d8d]">I&apos;m Marc, where should we start today?</p>
      </header>

      <form
        className="relative mt-8 rounded-[22px] border border-[#2a2a2a] bg-[#141414]"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <label htmlFor="marc-prompt" className="sr-only">
          Tell Marc what to do
        </label>
        <div className="relative">
          {draft.length === 0 ? (
            <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-3 text-[15px] leading-relaxed text-[#7a7a7a]">
              <span>Example: Who knows Quantum Innovations best? I need a warm intro</span>
              <span className="mt-0.5 shrink-0 rounded-md border border-[#3a3a3a] px-1.5 py-0.5 text-[11px] leading-none text-[#9a9a9a]">
                Tab
              </span>
            </div>
          ) : null}
          <textarea
            id="marc-prompt"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Tab" && !draft.trim()) {
                event.preventDefault();
                setDraft("Who knows Quantum Innovations best? I need a warm intro");
                return;
              }
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
            rows={2}
            className="w-full resize-none bg-transparent px-4 pb-1 pt-4 text-[15px] leading-relaxed text-white outline-none"
          />
        </div>
        <div className="flex items-center gap-0.5 px-2.5 pb-2.5">
          <button
            type="button"
            className={iconBtn}
            aria-label="Add to the message"
            onClick={() => document.getElementById("marc-prompt")?.focus()}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <div className="relative">
            <button
              type="button"
              className={iconBtn}
              aria-label="Mention an application"
              aria-expanded={mentionsOpen}
              onClick={() => {
                setMentionsOpen((open) => !open);
                setSkillsOpen(false);
              }}
            >
              @
            </button>
            {mentionsOpen ? (
              <ul className="absolute left-0 top-10 z-10 w-44 rounded-xl border border-[#2a2a2a] bg-[#1b1b1b] p-1 text-left shadow-lg">
                {APPS.map((app) => (
                  <li key={app.name}>
                    <button
                      type="button"
                      className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white hover:bg-white/5"
                      onClick={() => mention(app.name)}
                    >
                      {app.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <span className="mx-1.5 h-4 w-px bg-[#3a3a3a]" aria-hidden />
          <div className="relative">
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-1.5 text-sm text-[#e5e5e5] hover:bg-white/5"
              aria-expanded={skillsOpen}
              onClick={() => {
                setSkillsOpen((open) => !open);
                setMentionsOpen(false);
              }}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.7">
                <rect x="5" y="5" width="14" height="14" rx="2" />
                <rect x="9" y="9" width="6" height="6" rx="0.5" />
              </svg>
              Skills
            </button>
            {skillsOpen ? (
              <ul className="absolute left-0 top-10 z-10 w-48 rounded-xl border border-[#2a2a2a] bg-[#1b1b1b] p-1 text-left shadow-lg">
                {SKILLS.map((skill) => (
                  <li key={skill.label}>
                    <button
                      type="button"
                      className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white hover:bg-white/5"
                      onClick={() => {
                        setDraft(skill.prompt);
                        setSkillsOpen(false);
                        document.getElementById("marc-prompt")?.focus();
                      }}
                    >
                      {skill.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <span className="ml-2 inline-flex items-center gap-2 text-sm text-[#f3f3f3]">
            <span className="flex items-center" aria-hidden>
              <span className="h-3.5 w-6 rounded-full bg-gradient-to-br from-[#fb7185] to-[#f9a8d4]" />
              <span className="-ml-2.5 h-3.5 w-6 rounded-full bg-gradient-to-br from-[#e879f9] to-[#a78bfa]" />
              <span className="-ml-2.5 h-3.5 w-6 rounded-full bg-gradient-to-br from-[#818cf8] to-[#38bdf8]" />
            </span>
            Marc
          </span>
          <span className="flex-1" />
          <button
            type="button"
            className={iconBtn}
            aria-label={listening ? "Listening" : "Speak"}
            onClick={listen}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M6 11a6 6 0 0 0 12 0M12 17v4" />
            </svg>
          </button>
          <button
            type="submit"
            aria-label={busy ? "Working" : "Send"}
            aria-disabled={busy || !draft.trim()}
            className="grid size-10 place-items-center rounded-[12px] bg-white text-black"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
              <path d="M3.2 11.2 20.5 3.4c.7-.3 1.4.4 1.1 1.1l-7.8 17.3c-.3.7-1.3.7-1.6 0l-2.4-5.5-5.5-2.4c-.7-.3-.7-1.3 0-1.6z" />
            </svg>
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            disabled={busy}
            onClick={() => void send(action.prompt)}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#3a3a3a] bg-[#121212] px-3 text-sm text-[#e7e7e7] hover:bg-[#1c1c1c] disabled:opacity-50"
          >
            <ToolIcon name={action.icon} />
            {action.label}
          </button>
        ))}
      </div>

      {error ? (
        <p className="mt-4 text-center text-sm text-[#f0a0a0]" role="alert">
          {error}
        </p>
      ) : null}

      {thread && thread.turns.length > 0 ? (
        <section className="mt-6 rounded-[20px] border border-[#2a2a2a] bg-[#141414] px-4 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm text-[#d4d4d4]">This chat</h2>
            <button type="button" className="text-xs text-[#8d8d8d] hover:text-white" onClick={startNew}>
              New chat
            </button>
          </div>
          <ol className="space-y-4">
            {thread.turns.map((turn, index) => (
              <li key={`${turn.role}-${index}`} className="text-sm leading-relaxed">
                <p className="text-xs text-[#8d8d8d]">{turn.role === "you" ? "You" : "Marc"}</p>
                <p className="mt-1 whitespace-pre-wrap text-[#f5f5f5]">
                  <MarcText text={turn.text} />
                </p>
              </li>
            ))}
          </ol>
          {busy ? <p className="mt-4 text-sm text-[#8d8d8d]">Marc is working on that.</p> : null}
        </section>
      ) : null}

      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium text-white">Previous chats</h2>
          <div className="flex items-center gap-4 text-sm text-[#8d8d8d]">
            <button type="button" className="inline-flex items-center gap-1.5 hover:text-white" onClick={() => setChatsOpen(false)}>
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 12a8 8 0 1 1-2.2-5.5" />
                <path d="M20 4v5h-5" />
              </svg>
              Refresh
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 hover:text-white"
              aria-expanded={chatsOpen}
              onClick={() => setChatsOpen((open) => !open)}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" />
              </svg>
              {chatsOpen ? "Collapse" : "Expand"}
            </button>
          </div>
        </div>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {visibleChats.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => openThread(item)}
                className="flex h-full min-h-[92px] w-full flex-col items-start gap-3 rounded-2xl border border-[#2a2a2a] bg-[#161616] p-4 text-left hover:bg-[#1c1c1c]"
              >
                <MiniSpark />
                <span className="line-clamp-2 text-sm leading-snug text-[#ececec]">{item.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium text-white">Suggested applications</h2>
          <div className="flex items-center gap-4 text-sm text-[#8d8d8d]">
            {searchOpen ? (
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                aria-label="Search applications"
                className="h-8 w-40 rounded-full border border-[#2a2a2a] bg-transparent px-3 text-sm text-white outline-none placeholder:text-[#6f6f6f]"
              />
            ) : (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 hover:text-white"
                onClick={() => setSearchOpen(true)}
              >
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="6" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                Search
              </button>
            )}
            <button
              type="button"
              className="inline-flex items-center gap-1.5 hover:text-white"
              aria-expanded={appsOpen}
              onClick={() => setAppsOpen((open) => !open)}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" />
              </svg>
              {appsOpen ? "Collapse" : "Expand"}
            </button>
          </div>
        </div>
        {apps.length === 0 ? (
          <p className="mt-3 text-sm text-[#8d8d8d]">No application matches that.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {apps.map((app) => (
              <li key={app.name}>
                <Link
                  href={app.href}
                  className="flex h-full gap-3 rounded-2xl border border-[#2a2a2a] bg-[#161616] p-4 hover:bg-[#1c1c1c]"
                >
                  <AppMark mark={app.mark} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">{app.name}</span>
                      {app.essential ? (
                        <span className="rounded-full bg-[#2a2a2a] px-1.5 py-0.5 text-[10px] text-[#d4d4d4]">
                          Essential
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 line-clamp-3 block text-[13px] leading-snug text-[#8d8d8d]">
                      {app.detail}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
