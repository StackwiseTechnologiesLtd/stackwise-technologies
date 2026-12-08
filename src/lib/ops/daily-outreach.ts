import { discoverFirecrawlBatch } from "@/lib/growth/reddit-firecrawl-discover";
import { runOutreachCampaign } from "@/lib/growth/outreach-run";
import type { GrowthOutreachItem } from "@/lib/growth/outreach-types";

const TARGET = 5;
const FLOOR = 3;

/** Two searches a day. The set rotates so Marc is not asking the same question every morning. */
export const DAILY_FRICTION_QUERIES = [
  [
    "small business website not getting customer enquiries",
    "founder needs someone to own the website after launch",
  ],
  [
    "looking for help automating a manual business process",
    "operations bottleneck small company hiring help",
  ],
  [
    "need a booking system for my business",
    "website redesign but leads still go nowhere",
  ],
  [
    "our team is copying data between tools all day",
    "small business looking for workflow automation help",
  ],
] as const;

export function queriesForDay(dayKey: string): string[] {
  const n = Number(dayKey.replaceAll("-", ""));
  const index = Number.isFinite(n) ? n % DAILY_FRICTION_QUERIES.length : 0;
  return [...DAILY_FRICTION_QUERIES[index]];
}

export function zonedDayKey(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function zonedHour(now: Date, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
}

function firstSentence(body: string): string {
  const clean = body.replace(/\s+/g, " ").trim();
  const sentence = clean.split(/(?<=[.!?])\s/)[0] ?? clean;
  return sentence.slice(0, 160);
}

export function formatDailyOutreach(
  drafts: Array<{ name: string | null; company: string | null; body: string }>,
): string {
  if (drafts.length === 0) {
    return "I looked for people with a friction I can name. Nobody new had a real email today. I'll try again tomorrow. Nothing was sent.";
  }
  const lines = [
    `${drafts.length} outreach draft${drafts.length === 1 ? "" : "s"} for today. Each one names a friction I can see. Nothing sends until you approve.`,
  ];
  for (const draft of drafts) {
    const who = [draft.name?.trim(), draft.company?.trim()].filter(Boolean).join(" · ") || "Someone";
    lines.push(`• ${who} — ${firstSentence(draft.body)}`);
  }
  lines.push("Say approve when you want these to go out.");
  return lines.join("\n");
}

function waitingDrafts(items: GrowthOutreachItem[]) {
  return items
    .filter((item) => item.status === "awaiting_approval")
    .map((item) => ({
      name: item.recipientName,
      company: item.companyName,
      body: item.bodyText,
    }));
}

export async function runDailyOutreach(now = new Date()): Promise<string> {
  const timeZone = process.env.TIMEZONE || "Africa/Nairobi";
  try {
    const batch = await discoverFirecrawlBatch({
      queries: queriesForDay(zonedDayKey(now, timeZone)),
      limitPerQuery: 4,
      redditOnly: false,
      pauseMs: 1000,
    });
    if (batch.totals.errors > 0) {
      console.error("[marc] daily discover had errors", batch.totals.errors);
    }
  } catch (error) {
    console.error(
      "[marc] daily discover failed",
      error instanceof Error ? error.message.slice(0, 240) : "failed",
    );
  }
  const first = await runOutreachCampaign({
    limit: TARGET,
    createdBy: "marc",
    delivery: "approval",
    leadSource: "firecrawl",
    onlyUndrafted: true,
  });
  let drafts = waitingDrafts(first.items);
  if (drafts.length < FLOOR) {
    const more = await runOutreachCampaign({
      limit: TARGET - drafts.length,
      createdBy: "marc",
      delivery: "approval",
      onlyUndrafted: true,
    });
    drafts = drafts.concat(waitingDrafts(more.items));
  }
  return formatDailyOutreach(drafts);
}
