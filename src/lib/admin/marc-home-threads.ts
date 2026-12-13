import type { MarcTrace } from "@/lib/ops/marc-trace";
import type { PendingQuestion } from "@/lib/ops/slack-intent";

export type MarcTurn = {
  role: "you" | "marc";
  text: string;
  good?: boolean;
  trace?: MarcTrace;
  streaming?: boolean;
  /** Wall-clock ms for the thinking block (admin Marc stream). */
  thoughtMs?: number;
  /** How many trace steps finished before / during the reply. */
  stepsCompleted?: number;
  /** Latest phase label from the stream (`phase` events). */
  livePhase?: string;
};

export type MarcThread = {
  id: string;
  title: string;
  turns: MarcTurn[];
  asked: PendingQuestion;
  favorite?: boolean;
  /** Set when loaded from Neon (Slack DM thread). */
  channel?: "slack" | "admin";
  slackContinueUrl?: string | null;
  /** Neon `marc_conversations.id` after first admin turn is saved. */
  serverConversationId?: string;
};

export const MARC_THREADS_KEY = "marc-home-threads";

export const MARC_CHAT_STARTS = [
  "Find companies whose enquiry form drops people",
  "Draft outreach for the newest leads",
  "Who hasn't replied yet?",
  "What can you do?",
  "What's waiting?",
  "Check integrations",
  "What should I work on today?",
  "What needs triage?",
  "Promote the top fit to CRM",
  "How's the agency journey?",
];

export function loadMarcThreads(): MarcThread[] {
  if (typeof sessionStorage === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(MARC_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MarcThread[];
    return Array.isArray(parsed)
      ? parsed.filter((row) => row && row.id && row.title).slice(0, 48)
      : [];
  } catch {
    return [];
  }
}

export function saveMarcThreads(threads: MarcThread[]): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(MARC_THREADS_KEY, JSON.stringify(threads.slice(0, 48)));
}

export function upsertMarcThread(threads: MarcThread[], thread: MarcThread): MarcThread[] {
  return [thread, ...threads.filter((row) => row.id !== thread.id)].slice(0, 48);
}

export function mergeMarcThreadCatalog(saved: MarcThread[]): MarcThread[] {
  const byTitle = new Map<string, MarcThread>();
  for (const item of saved) byTitle.set(item.title, item);
  for (const title of MARC_CHAT_STARTS) {
    if (!byTitle.has(title)) {
      byTitle.set(title, { id: title, title, turns: [], asked: null, favorite: false });
    }
  }
  return [...byTitle.values()].sort(
    (a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)),
  );
}

export function marcThreadPreview(thread: MarcThread): string {
  const lastMarc = [...thread.turns].reverse().find((turn) => turn.role === "marc");
  if (lastMarc?.text.trim()) {
    const line = lastMarc.text.trim().split(/\n/).find(Boolean) ?? "";
    return line.length > 120 ? `${line.slice(0, 117)}…` : line;
  }
  const lastYou = [...thread.turns].reverse().find((turn) => turn.role === "you");
  if (lastYou?.text.trim()) return lastYou.text.trim();
  return "No messages yet";
}