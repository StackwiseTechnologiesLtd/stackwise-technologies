"use client";

import { marcToolCount, type MarcTrace, type MarcToolStep } from "@/lib/ops/marc-trace";

export function formatThoughtDuration(ms: number): string {
  if (ms < 800) return "Thought for a moment";
  const seconds = Math.max(1, Math.round(ms / 1000));
  return `Thought for ${seconds}s`;
}

type StepState = "pending" | "active" | "done";

function resolveStepState(index: number, stepsCompleted: number, isStreaming: boolean): StepState {
  if (index < stepsCompleted) return "done";
  if (index === stepsCompleted && isStreaming) return "active";
  if (!isStreaming && index < stepsCompleted) return "done";
  return "pending";
}

function MarcStepIcon({ icon }: { icon: MarcToolStep["icon"] }) {
  const common = "size-3.5 shrink-0";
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

function StepCheck() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 text-[#a3a3a3]" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function StepSpinner() {
  return (
    <span
      className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-[#525252] border-t-[#d4d4d4]"
      aria-hidden
    />
  );
}

function ThoughtSpark({ pulsing }: { pulsing?: boolean }) {
  return (
    <span
      className={`inline-flex size-4 shrink-0 items-center justify-center ${pulsing ? "animate-pulse" : ""}`}
      aria-hidden
    >
      <svg viewBox="0 0 16 16" className="size-3.5">
        <circle cx="8" cy="8" r="2" fill="#a3a3a3" />
        <circle cx="8" cy="2" r="1" fill="#737373" />
        <circle cx="8" cy="14" r="1" fill="#737373" />
        <circle cx="2" cy="8" r="1" fill="#737373" />
        <circle cx="14" cy="8" r="1" fill="#737373" />
      </svg>
    </span>
  );
}

export function MarcThinkingPanel({
  trace,
  isStreaming,
  hasAnswer,
  thoughtMs,
  stepsCompleted = 0,
  livePhase,
  open,
  onToggle,
}: {
  trace: MarcTrace;
  isStreaming: boolean;
  hasAnswer: boolean;
  thoughtMs?: number;
  stepsCompleted?: number;
  livePhase?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const steps = trace.steps ?? [];
  const toolCount = marcToolCount(trace);
  const showThinking = isStreaming && !hasAnswer;
  const headerLabel = showThinking
    ? "Thinking…"
    : thoughtMs
      ? formatThoughtDuration(thoughtMs)
      : toolCount > 0
        ? `${toolCount} step${toolCount === 1 ? "" : "s"}`
        : "Reasoning";

  const activeLabel =
    livePhase ??
    steps.find((_, i) => resolveStepState(i, stepsCompleted, isStreaming) === "active")?.label ??
    trace.working;

  if (!trace.working && toolCount === 0) return null;

  return (
    <div className="mb-1">
      <button
        type="button"
        className="flex w-full max-w-full items-center gap-2 rounded-md py-1 text-left text-[13px] text-[#a3a3a3] hover:text-[#d4d4d4]"
        aria-expanded={open}
        onClick={onToggle}
      >
        <ThoughtSpark pulsing={showThinking} />
        <span className={showThinking ? "animate-pulse text-[#d4d4d4]" : ""}>{headerLabel}</span>
        {showThinking && activeLabel ? (
          <span className="truncate text-xs text-[#525252]">· {activeLabel}</span>
        ) : null}
        <svg
          viewBox="0 0 24 24"
          className={`ml-auto size-3.5 shrink-0 text-[#525252] transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div className="mt-2 space-y-0 pl-1">
          <p className="border-l border-[#2a2a2a] pb-3 pl-4 text-[13px] leading-relaxed text-[#737373]">{trace.working}</p>
          {steps.map((step, index) => {
            const state = resolveStepState(index, stepsCompleted, isStreaming);
            return (
              <div
                key={`${step.label}-${index}`}
                className={`relative flex items-start gap-2 border-l pb-3 pl-4 text-[13px] ${
                  state === "active"
                    ? "border-[#525252] text-[#e5e5e5]"
                    : state === "done"
                      ? "border-[#2a2a2a] text-[#737373]"
                      : "border-[#1f1f1f] text-[#525252]"
                }`}
              >
                <span className="absolute -left-[5px] top-1.5 size-2 rounded-full bg-[#262626] ring-2 ring-[#0a0a0a]" aria-hidden />
                <span className="mt-0.5 flex w-4 justify-center">
                  {state === "done" ? (
                    <StepCheck />
                  ) : state === "active" ? (
                    <StepSpinner />
                  ) : (
                    <MarcStepIcon icon={step.icon} />
                  )}
                </span>
                <span className={state === "active" ? "animate-pulse" : ""}>{step.label}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}