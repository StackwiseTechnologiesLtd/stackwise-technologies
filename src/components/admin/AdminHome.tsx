"use client";

import { AdminAppLibrary } from "@/components/admin/AdminAppLibrary";
import {
  buildMarcTrace,
  buildMarcTraceForText,
  processingPreview,
  type MarcTrace,
} from "@/lib/ops/marc-trace";
import {
  classifyMarcIntent,
  type MarcIntent,
  type PendingQuestion,
} from "@/lib/ops/slack-intent";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type Turn = {
  role: "you" | "marc";
  text: string;
  good?: boolean;
  trace?: MarcTrace;
  streaming?: boolean;
};
type Thread = {
  id: string;
  title: string;
  turns: Turn[];
  asked: PendingQuestion;
  favorite?: boolean;
};

const THREADS_KEY = "marc-home-threads";

const STARTS = [
  "Find companies whose enquiry form drops people",
  "Draft outreach for the newest leads",
  "Who hasn't replied yet?",
  "What can you do?",
  "What's waiting?",
  "Check integrations",
  "What should I work on today?",
];

const SKILLS = [
  { label: "Find leads", detail: "Search for companies to write to", prompt: "Find new leads" },
  { label: "Draft outreach", detail: "Write the emails and wait for approval", prompt: "Run outreach" },
  { label: "Follow-ups", detail: "Who has not replied yet", prompt: "What follow-ups are due?" },
  { label: "Approvals", detail: "Letters and agreements waiting on you", prompt: "What's waiting?" },
  { label: "Integrations", detail: "Which tools are connected", prompt: "Check integrations" },
];

const ADDS = [
  { label: "Find new leads", prompt: "Find new leads" },
  { label: "What's waiting for approval", prompt: "What's waiting?" },
  { label: "Draft a follow-up", prompt: "What follow-ups are due?" },
  { label: "Check integrations", prompt: "Check integrations" },
  { label: "Recap today", prompt: "What should I work on today?" },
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

function loadThreads(): Thread[] {
  try {
    const raw = sessionStorage.getItem(THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Thread[];
    return Array.isArray(parsed) ? parsed.filter((row) => row && row.id && row.title).slice(0, 12) : [];
  } catch {
    return [];
  }
}

function followUps(title: string): string[] {
  const short = title.length > 72 ? `${title.slice(0, 72).trim()}…` : title;
  return [`Give me the short version of “${short}”`, "What should I do next?"];
}

function nextPickOptions(asked: PendingQuestion, title: string): string[] {
  if (asked === "approval") {
    return [
      "What should I check before I decide?",
      "Give me the short version of what's waiting",
      "Summarize the outreach letters",
    ];
  }
  if (asked === "followups") {
    return ["Who has not replied yet?", "What follow-ups are due?", "What should I work on today?"];
  }
  return [followUps(title)[0], "What should I do next?", "What's waiting?"];
}

function pickIsFillOnly(prompt: string, pending: PendingQuestion): boolean {
  const intent = classifyMarcIntent(prompt, pending);
  return (
    intent.type === "approve" ||
    intent.type === "deny" ||
    intent.type === "send_followups" ||
    intent.type === "run_outreach" ||
    intent.type === "discover"
  );
}

type TranscriptBlock =
  | { kind: "you"; text: string; index: number }
  | { kind: "marc"; userText: string; turns: { turn: Turn; index: number }[] };

function transcriptBlocks(turns: Turn[]): TranscriptBlock[] {
  const blocks: TranscriptBlock[] = [];
  let index = 0;
  while (index < turns.length) {
    const turn = turns[index];
    if (turn.role === "you") {
      blocks.push({ kind: "you", text: turn.text, index });
      index += 1;
      const group: { turn: Turn; index: number }[] = [];
      while (index < turns.length && turns[index].role === "marc") {
        group.push({ turn: turns[index], index });
        index += 1;
      }
      if (group.length > 0) blocks.push({ kind: "marc", userText: turn.text, turns: group });
      continue;
    }
    index += 1;
  }
  return blocks;
}

function MarcBusyTimeline({ intent }: { intent: MarcIntent }) {
  const trace = buildMarcTrace(intent);
  return (
    <div className="space-y-3 border-l border-white/10 pl-4">
      {trace.toolLabel ? (
        <div className="flex items-center gap-2 text-sm text-[#fafafa]">
          <MiniSpark />
          <span>1 tool used</span>
        </div>
      ) : null}
      <div>
        <p className="text-sm font-medium text-[#fafafa]">Working</p>
        <div className="mt-2 rounded-lg border border-white/10 bg-[#171717] px-3 py-2.5 text-sm leading-relaxed text-[#a3a3a3]">
          {trace.working}
        </div>
      </div>
      {trace.toolLabel ? (
        <div className="flex items-center gap-2 text-sm text-[#8a8a8a]">
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="6" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          {trace.toolLabel}
        </div>
      ) : null}
      <p className="text-sm text-[#8a8a8a]">Processing</p>
    </div>
  );
}

function MarcAgentBlock({
  userText,
  turns,
  showPicker,
  pickerOptions,
  pending,
  onPick,
  copiedIndex,
  onCopy,
  onGood,
  onRegenerate,
  busy,
}: {
  userText: string;
  turns: { turn: Turn; index: number }[];
  showPicker: boolean;
  pickerOptions: string[];
  pending: PendingQuestion;
  onPick: (prompt: string) => void;
  copiedIndex: number | null;
  onCopy: (index: number, text: string) => void;
  onGood: (index: number) => void;
  onRegenerate: () => void;
  busy: boolean;
}) {
  const primary = turns[0]?.turn;
  const extra = turns.slice(1).map((row) => row.turn);
  const trace = primary?.trace ?? buildMarcTraceForText(userText, pending);
  const primaryIndex = turns[0]?.index ?? 0;
  const isStreaming = Boolean(primary?.streaming);
  const [toolsOpen, setToolsOpen] = useState(true);
  const [workingOpen, setWorkingOpen] = useState(false);
  const [processingOpen, setProcessingOpen] = useState(false);
  const showWorking = workingOpen || isStreaming;

  if (!primary) return null;

  return (
    <div className="max-w-[95%] space-y-3 rounded-lg border border-white/10 bg-[#171717] px-3 py-2.5">
      {trace?.toolLabel ? (
        <button
          type="button"
          className="flex items-center gap-2 text-sm text-[#fafafa]"
          aria-expanded={toolsOpen}
          onClick={() => setToolsOpen((open) => !open)}
        >
          <MiniSpark />
          <span>1 tool used</span>
          <svg
            viewBox="0 0 24 24"
            className={`size-4 text-[#8a8a8a] transition-transform ${toolsOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      ) : null}

      {trace && (!trace.toolLabel || toolsOpen) ? (
        <div className="border-l border-white/10 pl-4">
          <button
            type="button"
            className="flex w-full items-center gap-2 text-left text-sm font-medium text-[#fafafa]"
            aria-expanded={showWorking}
            onClick={() => setWorkingOpen((open) => !open)}
          >
            <span className="size-1.5 shrink-0 rounded-full bg-[#fafafa]" aria-hidden />
            Working
            <svg
              viewBox="0 0 24 24"
              className={`ml-auto size-4 text-[#8a8a8a] transition-transform ${showWorking ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {showWorking ? (
            <div className="mt-2 rounded-lg border border-white/10 bg-[#171717] px-3 py-2.5 text-sm leading-relaxed text-[#a3a3a3]">
              {trace.working}
            </div>
          ) : null}

          {trace.toolLabel ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-[#8a8a8a]">
              <span className="size-1.5 shrink-0 rounded-full bg-[#525252]" aria-hidden />
              <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="11" cy="11" r="6" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              {trace.toolLabel}
            </div>
          ) : null}

          {trace.toolLabel && primary.text ? (
            <div className="mt-4">
              <button
                type="button"
                className="flex w-full items-center gap-2 text-left text-sm font-medium text-[#fafafa]"
                aria-expanded={processingOpen}
                onClick={() => setProcessingOpen((open) => !open)}
              >
                <span className="size-1.5 shrink-0 rounded-full bg-[#525252]" aria-hidden />
                Processing
                <svg
                  viewBox="0 0 24 24"
                  className={`ml-auto size-4 text-[#8a8a8a] transition-transform ${processingOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {processingOpen ? (
                <div className="mt-2 rounded-lg border border-white/10 bg-[#171717] px-3 py-2.5 text-sm leading-relaxed text-[#a3a3a3]">
                  {processingPreview(primary.text)}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="text-sm leading-relaxed whitespace-pre-wrap text-[#d4d4d4]">
        <MarcText text={primary.text || (isStreaming ? " " : "")} />
        {isStreaming ? <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#fafafa] align-middle" aria-hidden /> : null}
      </p>
      {extra.map((turn, extraIndex) => (
        <p key={`extra-${extraIndex}`} className="text-sm leading-relaxed whitespace-pre-wrap text-[#d4d4d4]">
          <MarcText text={turn.text} />
        </p>
      ))}

      {showPicker && pickerOptions.length > 0 ? (
        <div className="rounded-lg border border-white/10 bg-transparent p-4">
          <p className="text-sm font-medium text-[#fafafa]">What would you like me to do next?</p>
          <p className="mt-1 text-xs text-[#8a8a8a]">Pick one to continue</p>
          <div className="mt-3 space-y-1">
            {pickerOptions.map((option) => (
              <button
                key={option}
                type="button"
                disabled={busy}
                className="flex w-full items-center gap-3 rounded-lg border border-transparent px-2 py-2.5 text-left text-sm text-[#fafafa] hover:border-white/10 hover:bg-[#171717] disabled:opacity-50"
                onClick={() => onPick(option)}
              >
                <span className="grid size-4 shrink-0 place-items-center rounded-full border border-white/25" aria-hidden />
                {option}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          className="grid size-8 place-items-center rounded-md text-[#8a8a8a] hover:bg-white/5 hover:text-white"
          aria-label={copiedIndex === primaryIndex ? "Copied" : "Copy"}
          onClick={() => void onCopy(primaryIndex, primary.text)}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V5a2 2 0 0 1 2-2h10" />
          </svg>
        </button>
        <button
          type="button"
          className={`grid size-8 place-items-center rounded-md hover:bg-white/5 ${primary.good ? "text-[#fafafa]" : "text-[#8a8a8a]"}`}
          aria-label={primary.good ? "Marked good" : "Good response"}
          aria-pressed={Boolean(primary.good)}
          onClick={() => onGood(primaryIndex)}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M7 10v12M15 10V6a2 2 0 0 0-2-2h-1l-2.5 5" />
            <path d="M15 10h2.5a1.5 1.5 0 0 1 1.45 1.9l-1.7 6A2 2 0 0 1 15.35 20H9a2 2 0 0 1-2-1.72L5 11.5" />
          </svg>
        </button>
        <button
          type="button"
          className="grid size-8 place-items-center rounded-md text-[#8a8a8a] hover:bg-white/5 hover:text-white disabled:opacity-40"
          aria-label="Regenerate"
          disabled={busy}
          onClick={() => void onRegenerate()}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function dayPart(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function Spark({ className = "size-11" }: { className?: string }) {
  const rays = ["#fb7185", "#e879f9", "#818cf8", "#fbbf24", "#fb923c", "#c084fc", "#38bdf8", "#f472b6"];
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      {rays.map((color, index) => (
        <rect
          key={color}
          x="28.5"
          y="6"
          width="7"
          height="20"
          rx="3.5"
          fill={color}
          transform={`rotate(${index * 45} 32 32)`}
        />
      ))}
    </svg>
  );
}

function MiniSpark() {
  return <Spark className="size-4 shrink-0" />;
}

const CHATBOX_STYLE = {
  borderRadius: 18,
  minHeight: 106,
  border: "1px solid transparent",
  backgroundImage:
    "linear-gradient(#171717, #171717), linear-gradient(100deg, #5b2a4a, #5a3a2a, #45306a, #2a3a6a, #5a2a5a, #5b2a4a)",
  backgroundOrigin: "padding-box, border-box",
  backgroundClip: "padding-box, border-box",
  backgroundSize: "100% 100%, 200% 100%",
  boxShadow: "0 1px 2px rgba(0,0,0,0.4), 0 6px 20px -6px rgba(0,0,0,0.6)",
  animation: "marc-chatbox-drift 9s ease-in-out infinite alternate",
} as const;

function ToolIcon({ name }: { name: "user" | "doc" | "mail" | "clock" }) {
  const common = "size-4 shrink-0";
  if (name === "user") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <circle cx="12" cy="10" r="2.2" />
        <path d="M8.5 16.5c.8-1.4 2-2.1 3.5-2.1s2.7.7 3.5 2.1" />
      </svg>
    );
  }
  if (name === "doc") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
        <path d="M14 3v5h5M8 13h8M8 17h5" />
      </svg>
    );
  }
  if (name === "mail") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v5l3 2" />
    </svg>
  );
}

function AppMark({ mark }: { mark: AppCard["mark"] }) {
  const box = "grid size-8 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white";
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
  const [skillQuery, setSkillQuery] = useState("");
  const [addsOpen, setAddsOpen] = useState(false);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [threadsReady, setThreadsReady] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const transcriptRef = useRef<HTMLOListElement>(null);
  const speechRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    setPrevious(loadThreads());
    setThreadsReady(true);
  }, []);

  useEffect(() => {
    if (!threadsReady) return;
    sessionStorage.setItem(THREADS_KEY, JSON.stringify(previous));
  }, [previous, threadsReady]);

  const apps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? APPS.filter(
          (item) =>
            item.name.toLowerCase().includes(q) || item.detail.toLowerCase().includes(q),
        )
      : APPS;
    return q ? matched : matched.slice(0, 4);
  }, [query]);

  const allChatCards = useMemo(() => {
    const byTitle = new Map<string, Thread>();
    for (const item of previous) byTitle.set(item.title, item);
    for (const title of STARTS) {
      if (!byTitle.has(title)) {
        byTitle.set(title, { id: title, title, turns: [], asked: null, favorite: false });
      }
    }
    return [...byTitle.values()].sort(
      (a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)),
    );
  }, [previous]);
  const visibleChats = chatsOpen ? allChatCards : allChatCards.slice(0, 4);
  const visibleSkills = SKILLS.filter((skill) => {
    const q = skillQuery.trim().toLowerCase();
    return !q || skill.label.toLowerCase().includes(q) || skill.detail.toLowerCase().includes(q);
  });

  function remember(next: Thread) {
    setPrevious((rows) => [next, ...rows.filter((row) => row.id !== next.id)].slice(0, 12));
  }

  function fillDraft(text: string) {
    setDraft(text);
    setSkillsOpen(false);
    setAddsOpen(false);
    setMentionsOpen(false);
    setSkillQuery("");
    document.getElementById("marc-prompt")?.focus();
  }

  function closeMenus() {
    setSkillsOpen(false);
    setAddsOpen(false);
    setMentionsOpen(false);
    setSkillQuery("");
  }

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
    setPanelOpen(true);
    setError(null);
  }

  function startNew() {
    archiveCurrent();
    setThread(null);
    setPanelOpen(false);
    setDraft("");
    setError(null);
  }

  function mention(name: string) {
    setDraft((current) => `${current.trim()} @${name} `.trimStart());
    setMentionsOpen(false);
    document.getElementById("marc-prompt")?.focus();
  }

  function listen() {
    if (listening && speechRef.current) {
      speechRef.current.stop();
      speechRef.current = null;
      setListening(false);
      return;
    }
    type SpeechCtor = new () => {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      start: () => void;
      stop: () => void;
      onresult: ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
        resultIndex: number;
      }) => void) | null;
      onerror: ((event: { error: string }) => void) | null;
      onend: (() => void) | null;
    };
    const host = window as Window & {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = host.SpeechRecognition ?? host.webkitSpeechRecognition;
    if (!Ctor) {
      setError("This browser has no speech input.");
      return;
    }
    if (!window.isSecureContext) {
      setError("Speech input needs HTTPS or localhost.");
      return;
    }
    const rec = new Ctor();
    rec.lang = navigator.language?.trim() || "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    speechRef.current = rec;
    rec.onresult = (event) => {
      let chunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        chunk += event.results[i]?.[0]?.transcript ?? "";
      }
      if (chunk) setDraft((current) => `${current} ${chunk}`.trim());
    };
    rec.onerror = (event) => {
      setListening(false);
      speechRef.current = null;
      if (event.error === "not-allowed") {
        setError("Allow microphone access to speak to Marc.");
      } else if (event.error !== "aborted") {
        setError("Could not hear that. Try again.");
      }
    };
    rec.onend = () => {
      setListening(false);
      speechRef.current = null;
    };
    setListening(true);
    setError(null);
    try {
      rec.start();
    } catch {
      setListening(false);
      speechRef.current = null;
      setError("Speech input is not available.");
    }
  }

  function patchStreamingTurn(base: Thread, text: string, patch: Partial<Turn>): Thread {
    const turns = [...base.turns];
    const lastIndex = turns.length - 1;
    if (lastIndex < 0 || turns[lastIndex]?.role !== "marc") return base;
    turns[lastIndex] = { ...turns[lastIndex], text, ...patch };
    return { ...base, turns };
  }

  async function ask(clean: string, withYou: Thread) {
    setBusy(true);
    setError(null);
    setPanelOpen(true);
    const intent = classifyMarcIntent(clean, withYou.asked);
    const trace = buildMarcTrace(intent);
    const shell: Thread = {
      ...withYou,
      turns: [...withYou.turns, { role: "marc", text: "", trace, streaming: true }],
    };
    setThread(shell);

    try {
      const res = await fetch("/api/admin/marc?stream=1", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson",
        },
        body: JSON.stringify({ text: clean, pending: withYou.asked }),
      });
      if (!res.ok || !res.body) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? "Marc could not do that");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let body = "";
      let asked: PendingQuestion = withYou.asked;
      let working = trace.working;
      let toolLabel = trace.toolLabel;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as
            | { type: "trace"; working: string; toolLabel?: string }
            | { type: "delta"; text: string }
            | { type: "phase"; label: string }
            | { type: "done"; asked: PendingQuestion }
            | { type: "error"; message: string };

          if (event.type === "trace") {
            working = event.working;
            toolLabel = event.toolLabel;
          }
          if (event.type === "delta") body += event.text;
          if (event.type === "phase" && event.label) toolLabel = event.label;
          if (event.type === "done") asked = event.asked;
          if (event.type === "error") throw new Error(event.message);

          if (
            event.type === "trace" ||
            event.type === "delta" ||
            event.type === "phase"
          ) {
            const snapshotBody = body;
            const snapshotTrace = { working, toolLabel };
            setThread((current) =>
              current
                ? patchStreamingTurn(current, snapshotBody, {
                    trace: snapshotTrace,
                    streaming: true,
                  })
                : current,
            );
          }
        }
      }

      const finalBody = body;
      const finalTrace = { working, toolLabel };
      let nextThread: Thread | null = null;
      setThread((current) => {
        if (!current) return current;
        const turns = current.turns.map((turn, index) =>
          index === current.turns.length - 1 && turn.role === "marc"
            ? { ...turn, text: finalBody, streaming: false, trace: finalTrace }
            : turn,
        );
        nextThread = { ...current, turns, asked };
        return nextThread;
      });
      if (nextThread) remember(nextThread);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Marc could not do that");
      setThread((current) => {
        if (!current) return current;
        const turns = current.turns.filter((turn, index) => {
          if (index !== current.turns.length - 1) return true;
          return turn.role !== "marc" || turn.text.trim().length > 0;
        });
        return turns.length === current.turns.length ? current : { ...current, turns };
      });
    } finally {
      setBusy(false);
    }
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setDraft("");
    closeMenus();
    const base = thread ?? {
      id: crypto.randomUUID(),
      title: clean,
      turns: [],
      asked: null,
    };
    const withYou: Thread = {
      ...base,
      title: base.turns.length === 0 ? clean : base.title,
      turns: [...base.turns, { role: "you", text: clean }],
    };
    setThread(withYou);
    setPanelOpen(true);
    await ask(clean, withYou);
  }

  async function regenerate() {
    if (!thread || busy) return;
    const turns = [...thread.turns];
    while (turns.length > 0 && turns[turns.length - 1]?.role === "marc") turns.pop();
    const last = [...turns].reverse().find((turn) => turn.role === "you");
    if (!last) return;
    const base = { ...thread, turns };
    setThread(base);
    await ask(last.text, base);
  }

  async function copyTurn(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);
    } catch {
      setError("Could not copy that.");
    }
  }

  function markGood(index: number) {
    if (!thread) return;
    const turns = thread.turns.map((turn, i) =>
      i === index ? { ...turn, good: !turn.good } : turn,
    );
    const next = { ...thread, turns };
    setThread(next);
    remember(next);
  }

  function toggleFavorite() {
    if (!thread) return;
    const next = { ...thread, favorite: !thread.favorite };
    setThread(next);
    remember(next);
  }

  const iconBtn =
    "grid size-8 place-items-center rounded-md text-[#a3a3a3] hover:bg-white/5 hover:text-white";
  const iconBtnOn =
    "bg-white/10 text-[#fafafa] ring-1 ring-white/15";
  const drawerOpen = Boolean(panelOpen && thread);
  const example =
    drawerOpen && thread
      ? followUps(thread.title)[0]
      : "Who knows Quantum Innovations best? I need a warm intro";
  const blocks = thread ? transcriptBlocks(thread.turns) : [];
  const lastMarcBlock = [...blocks].reverse().find((block) => block.kind === "marc");
  const busyUserText = [...(thread?.turns ?? [])].reverse().find((turn) => turn.role === "you")?.text;
  const busyIntent = busyUserText
    ? classifyMarcIntent(busyUserText, thread?.asked ?? null)
    : ({ type: "chat" } satisfies MarcIntent);

  function handlePick(prompt: string) {
    if (pickIsFillOnly(prompt, thread?.asked ?? null)) fillDraft(prompt);
    else void send(prompt);
  }

  function closeChat() {
    archiveCurrent();
    setPanelOpen(false);
  }

  useEffect(() => {
    const node = transcriptRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [thread, busy, drawerOpen]);

  if (appsOpen) {
    return <AdminAppLibrary onBack={() => setAppsOpen(false)} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col pb-16 text-[#fafafa]">
      <header className="flex flex-col items-center gap-3 pt-8 text-center">
        <Spark className="size-11" />
        <h1
          className="text-center text-[30px] font-normal leading-[1.2] text-[#fafafa]"
          style={{ fontFamily: "var(--font-hedvig), ui-serif, Georgia, serif" }}
        >
          Good {dayPart()}, {greetingName(email)}
        </h1>
        <p className="text-xs leading-4 text-[#8a8a8a]">I&apos;m Marc, where should we start today?</p>
      </header>

      <div className="mx-auto mt-9 flex w-full max-w-[672px] flex-col items-center gap-6">
      <form
        className="relative flex w-full flex-col justify-between gap-3 p-2.5"
        style={CHATBOX_STYLE}
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <label htmlFor="marc-prompt" className="sr-only">
          Tell Marc what to do
        </label>
        <div className="relative flex min-h-11 items-start px-1 pt-1">
          {draft.length === 0 ? (
            <span className="pointer-events-none absolute top-1 right-1 left-1 overflow-hidden pl-1 text-sm leading-[22px] text-[#8a8a8a] opacity-80">
              Example: {example}
              <kbd className="ml-2 inline-flex h-5 translate-y-[-1px] items-center rounded border border-white/10 px-1 align-middle font-sans text-[10px] leading-none text-[#8a8a8a]">
                Tab
              </kbd>
            </span>
          ) : null}
          <textarea
            id="marc-prompt"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Tab" && !draft.trim()) {
                event.preventDefault();
                setDraft(example);
                return;
              }
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
            rows={2}
            className="marc-prompt min-h-11 w-full resize-none bg-transparent pl-1 text-sm leading-[22px] text-[#fafafa] outline-none"
          />
        </div>
        <div className="flex w-full items-center">
          <div className="relative">
          <button
            type="button"
            className={`${iconBtn} ${addsOpen ? iconBtnOn : ""}`}
            aria-label="Add to the message"
            aria-expanded={addsOpen}
            onClick={() => {
              setAddsOpen((open) => !open);
              setSkillsOpen(false);
              setMentionsOpen(false);
            }}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          {addsOpen ? (
            <ul className="absolute bottom-10 left-0 z-20 w-64 rounded-lg border border-white/10 bg-[#171717] p-1 text-left shadow-lg">
              {ADDS.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    className="w-full rounded-md px-2 py-1.5 text-left text-sm text-white hover:bg-white/5"
                    onClick={() => fillDraft(item.prompt)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="w-full rounded-md px-2 py-1.5 text-left text-sm text-white hover:bg-white/5"
                  onClick={() => {
                    setAddsOpen(false);
                    setMentionsOpen(true);
                  }}
                >
                  Mention an application
                </button>
              </li>
            </ul>
          ) : null}
          </div>
          <div className="relative">
            <button
              type="button"
              className={`${iconBtn} ${mentionsOpen ? iconBtnOn : ""}`}
              aria-label="Mention an application"
              aria-expanded={mentionsOpen}
              onClick={() => {
                setMentionsOpen((open) => !open);
                setSkillsOpen(false);
                setAddsOpen(false);
              }}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="4" />
                <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
              </svg>
            </button>
            {mentionsOpen ? (
              <ul className="absolute bottom-10 left-0 z-20 w-44 rounded-lg border border-white/10 bg-[#171717] p-1 text-left shadow-lg">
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
              className={`inline-flex h-[30px] items-center gap-1.5 rounded-md px-2 text-sm text-[#fafafa] hover:bg-white/5 ${skillsOpen ? iconBtnOn : ""}`}
              aria-expanded={skillsOpen}
              onClick={() => {
                setSkillsOpen((open) => !open);
                setMentionsOpen(false);
                setAddsOpen(false);
              }}
            >
              <svg viewBox="0 0 24 24" className="size-4 text-[#a3a3a3]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m10 9-3 3 3 3" />
                <path d="m14 15 3-3-3-3" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              Skills
            </button>
            {skillsOpen ? (
              <div className="absolute bottom-10 left-0 z-20 w-72 rounded-lg border border-white/10 bg-[#171717] p-1 text-left shadow-lg">
                <input
                  value={skillQuery}
                  onChange={(event) => setSkillQuery(event.target.value)}
                  placeholder="Search skills"
                  aria-label="Search skills"
                  className="mb-1 h-8 w-full rounded-md bg-transparent px-2 text-sm text-white outline-none placeholder:text-[#6f6f6f]"
                />
                <ul>
                  {visibleSkills.length === 0 ? (
                    <li className="px-2 py-1.5 text-sm text-[#8a8a8a]">No skill matches that.</li>
                  ) : (
                    visibleSkills.map((skill) => (
                      <li key={skill.label}>
                        <button
                          type="button"
                          className="w-full rounded-md px-2 py-1.5 text-left hover:bg-white/5"
                          onClick={() => fillDraft(skill.prompt)}
                        >
                          <span className="block text-sm text-white">{skill.label}</span>
                          <span className="block text-xs text-[#8a8a8a]">{skill.detail}</span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            ) : null}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            className={`${iconBtn} ${listening ? iconBtnOn : ""}`}
            aria-label={listening ? "Listening" : "Speak"}
            aria-pressed={listening}
            onClick={listen}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M12 19v3" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <rect x="9" y="2" width="6" height="13" rx="3" />
            </svg>
          </button>
          <button
            type="submit"
            aria-label={busy ? "Working" : "Send"}
            aria-disabled={busy || !draft.trim()}
            className="grid size-8 place-items-center bg-[#fafafa] text-[#0a0a0a]"
            style={{ borderRadius: 8 }}
          >
            <svg viewBox="0 0 24 24" className="size-4 -translate-x-px translate-y-px" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
              <path d="m21.854 2.147-10.94 10.939" />
            </svg>
          </button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap justify-center gap-2">
        {ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            disabled={busy}
            onClick={() => fillDraft(action.prompt)}
            className="inline-flex h-[30px] items-center gap-1.5 rounded-md border border-white/10 bg-[#171717] py-1 pr-2.5 pl-2 text-sm text-[#fafafa] shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-[#222] disabled:opacity-50"
          >
            <ToolIcon name={action.icon} />
            {action.label}
          </button>
        ))}
      </div>
      </div>

      {error ? (
        <p className="mt-4 text-center text-sm text-[#f0a0a0]" role="alert">
          {error}
        </p>
      ) : null}

      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium text-white">Previous chats</h2>
          <div className="flex items-center gap-4 text-sm text-[#8d8d8d]">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 hover:text-white"
              onClick={() => {
                setPrevious(loadThreads());
                setChatsOpen(false);
              }}
            >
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
                className="flex h-full min-h-[70px] w-full flex-col items-start gap-3 rounded-lg border border-white/10 bg-[#171717] p-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:border-white/20"
              >
                <span className="flex w-full items-center justify-between">
                  <MiniSpark />
                  {item.favorite ? <span className="text-[10px] text-[#f5d76e]">Favorite</span> : null}
                </span>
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
                className="h-8 w-40 rounded-lg border border-[#2a2a2a] bg-transparent px-3 text-sm text-white outline-none placeholder:text-[#6f6f6f]"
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
              onClick={() => setAppsOpen(true)}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" />
              </svg>
              Expand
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
                  className="flex h-full flex-col gap-2 rounded-lg border border-white/10 bg-[#171717] p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:border-white/20"
                >
                  <span className="flex items-center gap-2">
                    <AppMark mark={app.mark} />
                    <span className="text-sm font-medium text-white">{app.name}</span>
                    {app.essential ? (
                      <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-[#d4d4d4]">
                        Essential
                      </span>
                    ) : null}
                  </span>
                  <span className="line-clamp-2 text-xs leading-snug text-[#8a8a8a]">{app.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {drawerOpen && thread ? (
        <aside
          className="fixed top-14 right-0 bottom-0 z-30 flex w-[min(100%,480px)] flex-col border-l border-white/10 bg-[#0c0c0c] text-[#fafafa] shadow-2xl"
          aria-label="Chat with Marc"
        >
          <header className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 py-2.5">
            <p className="min-w-0 flex-1 truncate text-xs text-[#8a8a8a]">
              Agent <span className="text-[#525252]">/</span> Marc{" "}
              <span className="text-[#525252]">/</span>{" "}
              <span className="text-[#fafafa]">{thread.title}</span>
            </p>
            <button
              type="button"
              className={`grid size-8 place-items-center rounded-md hover:bg-white/5 ${thread.favorite ? "text-[#f5d76e]" : "text-[#8a8a8a]"}`}
              aria-label={thread.favorite ? "Unfavorite chat" : "Favorite chat"}
              aria-pressed={Boolean(thread.favorite)}
              onClick={toggleFavorite}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill={thread.favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.8 6.6 19.8l1-6.1L3.2 9.4l6.1-.9L12 3z" />
              </svg>
            </button>
            <button type="button" className="rounded-md px-2 py-1 text-xs text-[#8a8a8a] hover:bg-white/5 hover:text-white" onClick={startNew}>
              New
            </button>
            <button
              type="button"
              className="grid size-8 place-items-center rounded-md text-[#8a8a8a] hover:bg-white/5 hover:text-white"
              aria-label="Close chat"
              onClick={closeChat}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>
          <ol ref={transcriptRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {blocks.map((block, blockIndex) => {
              if (block.kind === "you") {
                return (
                  <li key={`you-${block.index}`} className="flex justify-end">
                    <p className="max-w-[85%] rounded-lg border border-white/10 bg-[#171717] px-3 py-2 text-sm leading-relaxed text-[#fafafa]">
                      {block.text}
                    </p>
                  </li>
                );
              }
              const isLastMarc = lastMarcBlock === block;
              const streaming = Boolean(block.turns[0]?.turn.streaming);
              return (
                <li key={`marc-${block.turns[0]?.index ?? blockIndex}`} className="flex justify-start">
                  <MarcAgentBlock
                    userText={block.userText}
                    turns={block.turns}
                    showPicker={isLastMarc && !busy && !streaming}
                    pickerOptions={nextPickOptions(thread.asked, thread.title)}
                    pending={thread.asked}
                    onPick={handlePick}
                    copiedIndex={copied}
                    onCopy={copyTurn}
                    onGood={markGood}
                    onRegenerate={regenerate}
                    busy={busy}
                  />
                </li>
              );
            })}
            {busy &&
            thread.turns[thread.turns.length - 1]?.role === "marc" &&
            !thread.turns[thread.turns.length - 1]?.text ? (
              <li>
                <MarcBusyTimeline intent={busyIntent} />
              </li>
            ) : null}
          </ol>
          <form
            className="shrink-0 border-t border-white/10 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft);
              document.getElementById("marc-prompt")?.focus();
            }}
          >
            <label htmlFor="marc-panel-prompt" className="sr-only">
              Continue with Marc
            </label>
            <div className="flex items-end gap-2 rounded-lg border border-white/10 bg-[#171717] px-2 py-2">
              <textarea
                id="marc-panel-prompt"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(draft);
                  }
                }}
                rows={2}
                placeholder="Continue with Marc"
                className="marc-prompt min-h-10 w-full resize-none bg-transparent text-sm leading-[22px] text-[#fafafa] outline-none placeholder:text-[#6f6f6f]"
              />
              <button
                type="submit"
                aria-label={busy ? "Working" : "Send"}
                disabled={busy || !draft.trim()}
                className="grid size-8 shrink-0 place-items-center rounded-md bg-[#fafafa] text-[#0a0a0a] disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
                </svg>
              </button>
            </div>
          </form>
        </aside>
      ) : null}
    </div>
  );
}
