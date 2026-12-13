"use client";

import {
  buildMarcTrace,
  buildMarcTraceForText,
  marcToolCount,
  processingPreview,
  splitMarcReply,
  type MarcTrace,
  type MarcToolStep,
} from "@/lib/ops/marc-trace";
import {
  classifyMarcIntent,
  type MarcIntent,
  type PendingQuestion,
} from "@/lib/ops/slack-intent";
import {
  APP_INTEGRATION_SERVICE_ID,
  appIntegrationChip,
  findIntegrationService,
} from "@/lib/admin/integration-app-status";
import {
  loadMarcThreads,
  mergeMarcThreadCatalog,
  saveMarcThreads,
  upsertMarcThread,
  MARC_CHAT_STARTS,
  type MarcThread as Thread,
  type MarcTurn as Turn,
} from "@/lib/admin/marc-home-threads";
import {
  isServerConversationId,
  marcThreadFromServer,
} from "@/lib/admin/marc-server-sync";
import type { MarcMessageRow } from "@/lib/ops/marc-conversations-repository";
import type { PlatformCredentialStatus } from "@/lib/growth/types";
import type { IntegrationServiceStatus } from "@/lib/integrations/repository";
import type { AgencyAttentionItem } from "@/lib/admin/agency-attention";
import type { CompanyPulse } from "@/lib/ops/company-pulse";
import { useToast } from "@/components/ToastProvider";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

const STARTS = MARC_CHAT_STARTS;

const SKILLS = [
  { label: "Find leads", detail: "Search for companies to write to", prompt: "Find new leads" },
  { label: "Draft outreach", detail: "Write the emails and wait for approval", prompt: "Run outreach" },
  { label: "Follow-ups", detail: "Who has not replied yet", prompt: "What follow-ups are due?" },
  { label: "Approvals", detail: "Letters and agreements waiting on you", prompt: "What's waiting?" },
  { label: "Integrations", detail: "Which tools are connected", prompt: "Check integrations" },
  { label: "Pipeline", detail: "CRM stage counts", prompt: "How's the pipeline?" },
  { label: "Triage inbox", detail: "Leads still in new/reviewed", prompt: "What needs triage?" },
  {
    label: "Promote to CRM",
    detail: "Top fits from Growth into pipeline",
    prompt: "Promote the top fit to CRM",
  },
  {
    label: "Agency journey",
    detail: "Reach-out through delivery",
    prompt: "How's the agency journey?",
  },
  {
    label: "Revenue",
    detail: "Open invoices and agreements",
    prompt: "Revenue status",
  },
  {
    label: "Funnel",
    detail: "New opportunities by stage (30d)",
    prompt: "Funnel report",
  },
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
    href: "/admin/integrations",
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

function MarcStepIcon({ icon }: { icon: MarcToolStep["icon"] }) {
  const common = "size-4 shrink-0 text-[#737373]";
  if (icon === "mail") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    );
  }
  if (icon === "doc") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
        <path d="M14 3v5h5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function MarcPickCard({
  options,
  busy,
  onPick,
}: {
  options: string[];
  busy: boolean;
  onPick: (prompt: string) => void;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#0c0c0c] p-4">
      <p className="text-[13px] font-medium text-[#fafafa]">What would you like me to do next?</p>
      <p className="mt-0.5 text-xs text-[#737373]">Pick one to continue</p>
      <div className="mt-3 space-y-0.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={busy}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-[13px] text-[#fafafa] hover:bg-[#171717] disabled:opacity-50"
            onClick={() => onPick(option)}
          >
            <span className="size-4 shrink-0 rounded-full border border-[#525252]" aria-hidden />
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function MarcFeedbackRow({
  copied,
  good,
  busy,
  onCopy,
  onGood,
  onRegenerate,
}: {
  copied: boolean;
  good: boolean;
  busy: boolean;
  onCopy: () => void;
  onGood: () => void;
  onRegenerate: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-0.5 pt-1">
      <button
        type="button"
        className={`grid size-7 place-items-center rounded-md hover:bg-white/5 ${copied ? "text-[#fafafa]" : "text-[#737373] hover:text-[#fafafa]"}`}
        aria-label={copied ? "Copied" : "Copy"}
        onClick={() => void onCopy()}
      >
        {copied ? (
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className={`grid size-7 place-items-center rounded-md hover:bg-white/5 ${good ? "text-[#fafafa]" : "text-[#737373]"}`}
        aria-label={good ? "Marked good" : "Good response"}
        aria-pressed={good}
        onClick={onGood}
      >
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 10v12" />
          <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
        </svg>
      </button>
      <button
        type="button"
        className="grid size-7 place-items-center rounded-md text-[#737373] hover:bg-white/5 hover:text-[#fafafa] disabled:opacity-40"
        aria-label="Regenerate"
        disabled={busy}
        onClick={() => void onRegenerate()}
      >
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M8 16H3v5" />
        </svg>
      </button>
    </div>
  );
}

function MarcReasoningTimeline({
  trace,
  isStreaming,
  answerText,
  toolsOpen,
  onToggleTools,
  workingOpen,
  onToggleWorking,
  processingOpen,
  onToggleProcessing,
}: {
  trace: MarcTrace;
  isStreaming: boolean;
  answerText: string;
  toolsOpen: boolean;
  onToggleTools: () => void;
  workingOpen: boolean;
  onToggleWorking: () => void;
  processingOpen: boolean;
  onToggleProcessing: () => void;
}) {
  const steps = trace.steps ?? [];
  const count = marcToolCount(trace);
  const showWorking = workingOpen || isStreaming;
  const showProcessing = processingOpen || (isStreaming && Boolean(answerText));

  if (count === 0 && !trace.working) return null;

  return (
    <div className="space-y-2">
      {count > 0 ? (
        <button
          type="button"
          className="flex items-center gap-2 text-[13px] text-[#fafafa]"
          aria-expanded={toolsOpen}
          onClick={onToggleTools}
        >
          <MiniSpark />
          <span>
            {count} tool{count === 1 ? "" : "s"} used
          </span>
          <svg
            viewBox="0 0 24 24"
            className={`size-3.5 text-[#737373] transition-transform ${toolsOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      ) : null}

      {toolsOpen || count === 0 ? (
        <div className="relative ml-1.5 border-l border-[#2a2a2a] pl-4">
          <div className="relative pb-3">
            <span className="absolute top-1 -left-[21px] size-2 rounded-full bg-[#525252]" aria-hidden />
            <button
              type="button"
              className="flex w-full items-center gap-2 text-left text-[13px] font-medium text-[#fafafa]"
              aria-expanded={showWorking}
              onClick={onToggleWorking}
            >
              Working
              <svg
                viewBox="0 0 24 24"
                className={`ml-auto size-3.5 text-[#737373] transition-transform ${showWorking ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {showWorking ? (
              <div className="mt-2 rounded-lg border border-white/5 bg-[#1a1a1a] px-3 py-2.5 text-[13px] leading-relaxed text-[#a3a3a3]">
                {trace.working}
              </div>
            ) : null}
          </div>

          {steps.map((step) => (
            <div
              key={step.label}
              className="relative flex items-center gap-2 pb-3 text-[13px] text-[#8a8a8a]"
            >
              <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-[#3a3a3a]" aria-hidden />
              <MarcStepIcon icon={step.icon} />
              {step.label}
            </div>
          ))}

          {answerText || isStreaming ? (
            <div className="relative pb-1">
              <span className="absolute top-1 -left-[21px] size-2 rounded-full bg-[#525252]" aria-hidden />
              <button
                type="button"
                className="flex w-full items-center gap-2 text-left text-[13px] font-medium text-[#fafafa]"
                aria-expanded={showProcessing}
                onClick={onToggleProcessing}
              >
                Processing
                <svg
                  viewBox="0 0 24 24"
                  className={`ml-auto size-3.5 text-[#737373] transition-transform ${showProcessing ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {showProcessing && answerText ? (
                <div className="mt-2 rounded-lg border border-white/5 bg-[#1a1a1a] px-3 py-2.5 text-[13px] leading-relaxed text-[#a3a3a3]">
                  {processingPreview(answerText)}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function MarcBusyTimeline({ intent, userText }: { intent: MarcIntent; userText: string }) {
  const trace = buildMarcTrace(intent, userText);
  return (
    <MarcReasoningTimeline
      trace={trace}
      isStreaming
      answerText=""
      toolsOpen
      onToggleTools={() => {}}
      workingOpen
      onToggleWorking={() => {}}
      processingOpen={false}
      onToggleProcessing={() => {}}
    />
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
  onOpenComposer,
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
  onOpenComposer: (text: string) => void;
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

  if (!primary) return null;

  const fullText = primary.text;
  const { intro, body, draftTitle } = splitMarcReply(fullText);

  return (
    <div className="w-full space-y-3">
      <MarcReasoningTimeline
        trace={trace}
        isStreaming={isStreaming}
        answerText={fullText}
        toolsOpen={toolsOpen}
        onToggleTools={() => setToolsOpen((open) => !open)}
        workingOpen={workingOpen}
        onToggleWorking={() => setWorkingOpen((open) => !open)}
        processingOpen={processingOpen}
        onToggleProcessing={() => setProcessingOpen((open) => !open)}
      />

      {intro ? (
        <p className="text-[13px] leading-relaxed text-[#d4d4d4]">
          <MarcText text={intro} />
          {isStreaming && !body ? (
            <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-[#fafafa] align-middle" aria-hidden />
          ) : null}
        </p>
      ) : isStreaming ? (
        <span className="inline-block h-3.5 w-0.5 animate-pulse bg-[#fafafa]" aria-hidden />
      ) : null}

      {body && draftTitle ? (
        <div className="rounded-lg border border-white/10 bg-[#0c0c0c] p-3">
          <p className="text-[13px] font-medium text-[#fafafa]">{draftTitle}</p>
          <p className="mt-2 max-h-32 overflow-y-auto text-[13px] leading-relaxed whitespace-pre-wrap text-[#a3a3a3]">
            <MarcText text={body} />
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3">
            <button
              type="button"
              className="inline-flex h-8 items-center gap-2 rounded-md border border-white/10 bg-[#171717] px-3 text-[13px] text-[#fafafa] hover:bg-[#222]"
              onClick={() => onOpenComposer(fullText)}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              Open in composer
            </button>
            <span className="text-xs text-[#737373]">Nothing is sent until you press Send</span>
          </div>
        </div>
      ) : null}

      {extra.map((turn, extraIndex) => (
        <p key={`extra-${extraIndex}`} className="text-[13px] leading-relaxed whitespace-pre-wrap text-[#d4d4d4]">
          <MarcText text={turn.text} />
        </p>
      ))}

      {showPicker && pickerOptions.length > 0 ? (
        <MarcPickCard options={pickerOptions} busy={busy} onPick={onPick} />
      ) : null}

      {!isStreaming && fullText ? (
        <MarcFeedbackRow
          copied={copiedIndex === primaryIndex}
          good={Boolean(primary.good)}
          busy={busy}
          onCopy={() => void onCopy(primaryIndex, fullText)}
          onGood={() => onGood(primaryIndex)}
          onRegenerate={onRegenerate}
        />
      ) : null}
    </div>
  );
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

const DRAWER_CHATBOX_STYLE = {
  borderRadius: 12,
  minHeight: 92,
  border: "1px solid transparent",
  backgroundImage:
    "linear-gradient(#171717, #171717), linear-gradient(100deg, #5b2a4a, #5a3a2a, #45306a, #2a3a6a, #5a2a5a, #5b2a4a)",
  backgroundOrigin: "padding-box, border-box",
  backgroundClip: "padding-box, border-box",
  backgroundSize: "100% 100%, 200% 100%",
  boxShadow: "0 1px 2px rgba(0,0,0,0.4)",
} as const;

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

function AppConnectionChip({
  service,
  mark,
  platformSessions,
}: {
  service: IntegrationServiceStatus | null;
  mark: keyof typeof APP_INTEGRATION_SERVICE_ID;
  platformSessions?: PlatformCredentialStatus[] | null;
}) {
  const chip = appIntegrationChip(service, { mark, platformSessions: platformSessions ?? undefined });
  if (!chip) return null;
  const toneClass =
    chip.tone === "ok"
      ? "text-[#86efac]"
      : chip.tone === "warn"
        ? "text-[#fca5a5]"
        : "text-[#a3a3a3]";
  return <span className={`text-[11px] leading-snug ${toneClass}`}>{chip.text}</span>;
}

export function AdminHome({
  email,
  greetingHeading,
  integrationServices = null,
  platformSessions = null,
  companyPulse = null,
  attentionItems = [],
}: {
  email: string;
  greetingHeading: string;
  integrationServices?: IntegrationServiceStatus[] | null;
  platformSessions?: PlatformCredentialStatus[] | null;
  companyPulse?: CompanyPulse | null;
  attentionItems?: AgencyAttentionItem[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const deepLinkHandled = useRef(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [previous, setPrevious] = useState<Thread[]>([]);
  const [threadsHydrated, setThreadsHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [skillQuery, setSkillQuery] = useState("");
  const [addsOpen, setAddsOpen] = useState(false);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const transcriptRef = useRef<HTMLOListElement>(null);
  const speechRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    setPrevious(loadMarcThreads());
    setThreadsHydrated(true);
  }, []);

  useEffect(() => {
    if (!threadsHydrated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/marc/conversations", { credentials: "include" });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          conversations?: Array<{
            id: string;
            title: string;
            preview: string | null;
            messageCount: number;
            slackContinueUrl: string | null;
            source: "slack" | "admin";
          }>;
        };
        const rows = json.conversations ?? [];
        if (rows.length === 0 || cancelled) return;
        setPrevious((current) => {
          const merged = [...current];
          for (const row of rows.slice(0, 12)) {
            const fromServer: Thread = {
              id: row.id,
              title: row.title,
              turns:
                row.preview?.trim()
                  ? [{ role: "marc", text: row.preview }]
                  : row.messageCount > 0
                    ? [{ role: "marc", text: `${row.messageCount} messages` }]
                    : [],
              asked: null,
              serverConversationId: row.id,
              channel: row.source,
              slackContinueUrl: row.slackContinueUrl,
            };
            const idx = merged.findIndex(
              (item) => item.serverConversationId === row.id || item.id === row.id,
            );
            if (idx >= 0) merged[idx] = { ...merged[idx], ...fromServer };
            else merged.unshift(fromServer);
          }
          return merged.slice(0, 24);
        });
      } catch {
        /* sessionStorage-only fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [threadsHydrated]);

  useEffect(() => {
    if (!threadsHydrated) return;
    saveMarcThreads(previous);
  }, [previous, threadsHydrated]);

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
  const visibleChats = allChatCards.slice(0, 4);
  const visibleSkills = SKILLS.filter((skill) => {
    const q = skillQuery.trim().toLowerCase();
    return !q || skill.label.toLowerCase().includes(q) || skill.detail.toLowerCase().includes(q);
  });

  function remember(next: Thread) {
    setPrevious((rows) => upsertMarcThread(rows, next).slice(0, 12));
  }

  function persistOpenThread() {
    if (thread && thread.turns.length > 0) remember(thread);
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
    setPrevious((rows) => upsertMarcThread(rows, thread).slice(0, 12));
  }

  function openThread(next: Thread) {
    const serverId =
      next.serverConversationId ??
      (isServerConversationId(next.id) ? next.id : null);

    if (serverId) {
      void (async () => {
        try {
          const res = await fetch(`/api/admin/marc/conversations/${serverId}`, {
            credentials: "include",
          });
          if (res.ok) {
            const json = (await res.json()) as {
              conversation: Parameters<typeof marcThreadFromServer>[0];
              messages: MarcMessageRow[];
            };
            const loaded = marcThreadFromServer(json.conversation, json.messages);
            setPrevious((rows) => {
              const archived =
                thread && thread.turns.length > 0 && thread.id !== loaded.id ? [thread] : [];
              return [
                ...archived,
                ...rows.filter((row) => row.id !== loaded.id && row.id !== thread?.id),
              ].slice(0, 12);
            });
            setThread({ ...loaded, favorite: next.favorite });
            setPanelOpen(true);
            setError(null);
            return;
          }
        } catch {
          /* fall through to local thread */
        }
        openLocalThread(next);
      })();
      return;
    }
    openLocalThread(next);
  }

  function openLocalThread(next: Thread) {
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
        12,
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

  useEffect(() => {
    if (deepLinkHandled.current) return;
    const threadId = searchParams.get("thread");
    const conversationId = searchParams.get("conversation");
    const draftParam = searchParams.get("draft");
    const isNew = searchParams.get("new") === "1";
    if (!threadId && !conversationId && !isNew && !draftParam) return;
    deepLinkHandled.current = true;

    queueMicrotask(async () => {
      if (isNew) {
        startNew();
      } else if (conversationId && isServerConversationId(conversationId)) {
        const id = decodeURIComponent(conversationId);
        try {
          const res = await fetch(`/api/admin/marc/conversations/${id}`, {
            credentials: "include",
          });
          if (res.ok) {
            const json = (await res.json()) as {
              conversation: Parameters<typeof marcThreadFromServer>[0];
              messages: MarcMessageRow[];
            };
            const loaded = marcThreadFromServer(json.conversation, json.messages);
            setThread(loaded);
            setPanelOpen(loaded.turns.length > 0);
            remember(loaded);
          }
        } catch {
          /* ignore */
        }
      } else if (threadId) {
        const id = decodeURIComponent(threadId);
        const found = mergeMarcThreadCatalog(loadMarcThreads()).find((row) => row.id === id);
        if (found && found.turns.length > 0) {
          openThread(found);
        } else {
          const draftText = draftParam ? decodeURIComponent(draftParam) : found?.title ?? "";
          setDraft(draftText);
          window.requestAnimationFrame(() => document.getElementById("marc-prompt")?.focus());
        }
      } else if (draftParam) {
        setDraft(decodeURIComponent(draftParam));
        window.requestAnimationFrame(() => document.getElementById("marc-prompt")?.focus());
      }

      router.replace("/admin");
    });
  }, [searchParams, router]);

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
    const trace = buildMarcTrace(intent, clean);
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
        body: JSON.stringify({
          text: clean,
          pending: withYou.asked,
          title: withYou.title,
          ...(withYou.serverConversationId
            ? { conversationId: withYou.serverConversationId }
            : {}),
        }),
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
      let steps = trace.steps;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as
            | { type: "trace"; working: string; toolLabel?: string; steps?: MarcTrace["steps"] }
            | { type: "delta"; text: string }
            | { type: "phase"; label: string }
            | { type: "done"; asked: PendingQuestion }
            | { type: "error"; message: string };

          if (event.type === "trace") {
            working = event.working;
            toolLabel = event.toolLabel;
            if (event.steps) steps = event.steps;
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
            const snapshotTrace = { working, toolLabel, steps };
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
      const finalTrace = { working, toolLabel, steps };
      let nextThread: Thread | null = null;
      setThread((current) => {
        if (!current) return current;
        const turns = current.turns.map((turn, index) =>
          index === current.turns.length - 1 && turn.role === "marc"
            ? { ...turn, text: finalBody, streaming: false, trace: finalTrace }
            : turn,
        );
        const headerId = res.headers.get("X-Marc-Conversation-Id");
        const serverConversationId =
          headerId && isServerConversationId(headerId)
            ? headerId
            : current.serverConversationId;
        nextThread = {
          ...current,
          turns,
          asked,
          ...(serverConversationId ? { serverConversationId } : {}),
        };
        return nextThread;
      });
      if (nextThread) remember(nextThread);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Marc could not do that";
      setError(message);
      setThread((current) => {
        if (!current) return current;
        const turns = current.turns.map((turn, index) => {
          if (index !== current.turns.length - 1 || turn.role !== "marc") return turn;
          return {
            ...turn,
            text: turn.text.trim() ? turn.text : message,
            streaming: false,
          };
        });
        return { ...current, turns };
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
      toast.success("Copied to clipboard");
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

  function openInComposer(text: string) {
    fillDraft(text);
    document.getElementById("marc-panel-prompt")?.focus();
  }

  function closeChat() {
    archiveCurrent();
    setPanelOpen(false);
  }

  useEffect(() => {
    if (copied === null) return;
    const timer = window.setTimeout(() => setCopied(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    const node = transcriptRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [thread, busy, drawerOpen]);

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col pb-16 text-[#fafafa]">
      <header className="flex flex-col items-center gap-3 pt-8 text-center">
        <Spark className="size-11" />
        <h1
          className="text-center text-[30px] font-normal leading-[1.2] text-[#fafafa]"
          style={{ fontFamily: "var(--font-hedvig), ui-serif, Georgia, serif" }}
          suppressHydrationWarning
        >
          {greetingHeading}
        </h1>
        <p className="text-xs leading-4 text-[#8a8a8a]">I&apos;m Marc, where should we start today?</p>
        {companyPulse ? (
          <p className="max-w-md text-sm leading-snug text-[#a3a3a3]">
            {companyPulse.headline}
            {companyPulse.pendingApprovals > 0 ? (
              <>
                {" "}
                <Link href="/admin/approvals" className="text-[#e5e5e5] underline-offset-2 hover:underline">
                  Review
                </Link>
              </>
            ) : null}
          </p>
        ) : null}
        {attentionItems.length > 0 ? (
          <ul className="mt-2 flex max-w-lg flex-wrap justify-center gap-2 px-2">
            {attentionItems.map((item) => (
              <li key={item.href + item.label}>
                <Link
                  href={item.href}
                  className={`rounded-full border px-2.5 py-1 text-[11px] leading-snug hover:bg-white/5 ${
                    item.tone === "danger"
                      ? "border-[#7f1d1d]/60 text-[#fca5a5]"
                      : item.tone === "warn"
                        ? "border-amber-500/30 text-amber-100/90"
                        : "border-white/15 text-[#a3a3a3]"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/admin/overview"
                className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[#737373] hover:text-white"
              >
                Overview
              </Link>
            </li>
          </ul>
        ) : null}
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
              onClick={() => setPrevious(loadMarcThreads())}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 12a8 8 0 1 1-2.2-5.5" />
                <path d="M20 4v5h-5" />
              </svg>
              Refresh
            </button>
            <Link
              href="/admin/conversations"
              className="inline-flex items-center gap-1.5 hover:text-white"
              onClick={persistOpenThread}
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" />
              </svg>
              Expand
            </Link>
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
                {item.channel === "slack" ? (
                  <span className="text-[10px] text-[#737373]">Slack thread</span>
                ) : null}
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
            <Link
              href="/admin/integrations"
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" />
              </svg>
              Integrations
            </Link>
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
                  <AppConnectionChip
                    mark={app.mark}
                    platformSessions={platformSessions}
                    service={findIntegrationService(
                      integrationServices ?? [],
                      APP_INTEGRATION_SERVICE_ID[app.mark],
                    )}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {drawerOpen && thread ? (
        <>
        <button
          type="button"
          className="fixed inset-0 top-14 z-20 bg-black/50 sm:bg-black/40"
          aria-label="Close chat"
          onClick={closeChat}
        />
        <aside
          className="fixed top-14 right-0 bottom-0 z-30 flex w-[min(100%,420px)] flex-col border-l border-white/10 bg-[#0a0a0a] text-[#fafafa] shadow-2xl"
          aria-label="Chat with Marc"
        >
          <header className="flex h-11 shrink-0 items-center gap-1 border-b border-white/10 px-3">
            <p className="min-w-0 flex-1 truncate text-[11px] leading-none text-[#737373]">
              Agent <span className="text-[#404040]">/</span> Marc{" "}
              <span className="text-[#404040]">/</span>{" "}
              <span className="text-[#e5e5e5]">{thread.title}</span>
            </p>
            <button
              type="button"
              className={`grid size-8 place-items-center rounded-md hover:bg-white/5 ${thread.favorite ? "text-[#f5d76e]" : "text-[#737373]"}`}
              aria-label={thread.favorite ? "Unfavorite chat" : "Favorite chat"}
              aria-pressed={Boolean(thread.favorite)}
              onClick={toggleFavorite}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill={thread.favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
              </svg>
            </button>
            {thread.slackContinueUrl ? (
              <a
                href={thread.slackContinueUrl}
                target="_blank"
                rel="noreferrer"
                className="grid size-8 place-items-center rounded-md text-[#737373] hover:bg-white/5 hover:text-[#fafafa]"
                aria-label="Continue in Slack"
                title="Continue in Slack"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M15 3h6v6" />
                  <path d="M10 14 21 3" />
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                </svg>
              </a>
            ) : null}
            <Link
              href="/admin/conversations"
              className="grid size-8 place-items-center rounded-md text-[#737373] hover:bg-white/5 hover:text-[#fafafa]"
              aria-label="All conversations"
              onClick={persistOpenThread}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect width="18" height="18" x="3" y="3" rx="2" />
                <path d="M15 3v18" />
              </svg>
            </Link>
            <button
              type="button"
              className="grid size-8 place-items-center rounded-md text-[#737373] hover:bg-white/5 hover:text-[#fafafa]"
              aria-label="Close chat"
              onClick={closeChat}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </header>
          <ol ref={transcriptRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
            {blocks.map((block, blockIndex) => {
              if (block.kind === "you") {
                return (
                  <li key={`you-${block.index}`} className="flex justify-end">
                    <p className="max-w-[92%] rounded-lg bg-[#1a1a1a] px-3 py-2.5 text-[13px] leading-relaxed text-[#f5f5f5]">
                      {block.text}
                    </p>
                  </li>
                );
              }
              const isLastMarc = lastMarcBlock === block;
              const streaming = Boolean(block.turns[0]?.turn.streaming);
              return (
                <li key={`marc-${block.turns[0]?.index ?? blockIndex}`} className="w-full">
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
                    onOpenComposer={openInComposer}
                    busy={busy}
                  />
                </li>
              );
            })}
            {busy &&
            thread.turns[thread.turns.length - 1]?.role === "marc" &&
            !thread.turns[thread.turns.length - 1]?.text &&
            busyUserText ? (
              <li>
                <MarcBusyTimeline intent={busyIntent} userText={busyUserText} />
              </li>
            ) : null}
          </ol>
          <form
            className="relative shrink-0 border-t border-white/10 bg-[#0a0a0a] p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft);
            }}
          >
            {addsOpen ? (
              <ul className="absolute bottom-[7.5rem] left-3 z-50 w-56 rounded-lg border border-white/10 bg-[#171717] p-1 text-left shadow-lg">
                {ADDS.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      className="w-full rounded-md px-2 py-1.5 text-left text-sm text-white hover:bg-white/5"
                      onClick={() => {
                        fillDraft(item.prompt);
                        document.getElementById("marc-panel-prompt")?.focus();
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {mentionsOpen ? (
              <ul className="absolute bottom-[7.5rem] left-12 z-50 w-44 rounded-lg border border-white/10 bg-[#171717] p-1 text-left shadow-lg">
                {APPS.map((app) => (
                  <li key={app.name}>
                    <button
                      type="button"
                      className="w-full rounded-md px-2 py-1.5 text-left text-sm text-white hover:bg-white/5"
                      onClick={() => mention(app.name)}
                    >
                      {app.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {skillsOpen ? (
              <div className="absolute bottom-[7.5rem] left-3 z-50 w-64 rounded-lg border border-white/10 bg-[#171717] p-1 shadow-lg">
                <input
                  value={skillQuery}
                  onChange={(event) => setSkillQuery(event.target.value)}
                  placeholder="Search skills"
                  aria-label="Search skills"
                  className="mb-1 h-8 w-full rounded-md bg-transparent px-2 text-sm text-white outline-none placeholder:text-[#6f6f6f]"
                />
                <ul>
                  {visibleSkills.map((skill) => (
                    <li key={skill.label}>
                      <button
                        type="button"
                        className="w-full rounded-md px-2 py-1.5 text-left hover:bg-white/5"
                        onClick={() => {
                          fillDraft(skill.prompt);
                          document.getElementById("marc-panel-prompt")?.focus();
                        }}
                      >
                        <span className="block text-sm text-white">{skill.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="relative flex flex-col justify-between gap-2 p-2" style={DRAWER_CHATBOX_STYLE}>
              <label htmlFor="marc-panel-prompt" className="sr-only">
                Continue with Marc
              </label>
              <div className="relative flex min-h-9 items-start px-0.5 pt-0.5">
                {draft.length === 0 ? (
                  <span className="pointer-events-none absolute top-0.5 right-0.5 left-0.5 overflow-hidden text-[13px] leading-[20px] text-[#737373]">
                    Example: {example}
                  </span>
                ) : null}
                <textarea
                  id="marc-panel-prompt"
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
                  className="marc-prompt min-h-9 w-full resize-none bg-transparent text-[13px] leading-[20px] text-[#fafafa] outline-none"
                />
              </div>
              <div className="flex w-full items-center">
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
                <button
                  type="button"
                  className={`${iconBtn} ml-1 ${mentionsOpen ? iconBtnOn : ""}`}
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
                <span className="mx-1.5 h-4 w-px bg-[#3a3a3a]" aria-hidden />
                <button
                  type="button"
                  className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13px] text-[#fafafa] hover:bg-white/5 ${skillsOpen ? iconBtnOn : ""}`}
                  aria-expanded={skillsOpen}
                  onClick={() => {
                    setSkillsOpen((open) => !open);
                    setMentionsOpen(false);
                    setAddsOpen(false);
                  }}
                >
                  <svg viewBox="0 0 24 24" className="size-3.5 text-[#a3a3a3]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="m10 9-3 3 3 3" />
                    <path d="m14 15 3-3-3-3" />
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                  </svg>
                  Skills
                </button>
                <div className="ml-auto flex items-center gap-1.5">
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
                    disabled={busy || !draft.trim()}
                    className="grid size-8 place-items-center rounded-md bg-[#fafafa] text-[#0a0a0a] disabled:opacity-40"
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </aside>
        </>
      ) : null}
    </div>
  );
}
