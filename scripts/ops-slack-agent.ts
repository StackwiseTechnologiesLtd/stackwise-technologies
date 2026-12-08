/**
 * Local Socket Mode loop. Production runs on the Cloudflare Worker
 * (`MarcSocket` Durable Object, cron every 2 minutes). Do not run this
 * while the Worker is connected — Slack allows one socket per app.
 */
import fs from "node:fs";
import path from "node:path";
import { App } from "@slack/bolt";
import {
  listUnannouncedApprovals,
  markApprovalSlackAnnounced,
} from "@/lib/ops/approvals";
import { buildDailyStandup } from "@/lib/ops/daily-standup";
import { handleMarcTurn, marcApprovalPing } from "@/lib/ops/slack-ops";
import { slackOperatorIds, type PendingQuestion } from "@/lib/ops/slack-intent";
import { toSlackMrkdwn } from "@/lib/ops/slack-mrkdwn";

function loadEnvFile(filename: string) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (!process.env[key]) process.env[key] = trimmed.slice(eq + 1).trim();
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env.prod");

const userToken = process.env.MARC_SLACK_USER_TOKEN?.trim();
const appToken = process.env.MARC_SLACK_APP_TOKEN?.trim();
const personaId = process.env.MARC_PERSONA_USER_ID?.trim();

if (!userToken || !appToken || !personaId) {
  console.error(
    "Set MARC_SLACK_USER_TOKEN, MARC_SLACK_APP_TOKEN, and MARC_PERSONA_USER_ID (the Marc app from agency/slack_bot).",
  );
  process.exit(1);
}

type SlackMessage = {
  user?: string;
  text?: string;
  channel?: string;
  channel_type?: string;
  subtype?: string;
  ts?: string;
  thread_ts?: string;
  client_msg_id?: string;
};

function isChatMessage(message: SlackMessage): message is SlackMessage & {
  user: string;
  text: string;
  channel: string;
  ts: string;
} {
  return Boolean(message.user && message.channel && message.ts && typeof message.text === "string");
}

const seen = new Set<string>();
const pendingByChannel = new Map<string, PendingQuestion>();

const app = new App({
  token: userToken,
  appToken,
  socketMode: true,
});

app.message(async ({ message, say }) => {
  const event = message as SlackMessage;
  if (event.subtype && event.subtype !== "file_share") return;
  if (!isChatMessage(event)) return;
  if (event.user === personaId) return;

  const isDm = event.channel_type === "im" || event.channel.startsWith("D");
  const mentioned =
    event.text.includes(`<@${personaId}>`) || /\bmarc\b/i.test(event.text);
  if (!isDm && !mentioned) return;

  const key = event.client_msg_id ?? `${event.channel}:${event.ts}`;
  if (seen.has(key)) return;
  seen.add(key);
  if (seen.size > 500) seen.clear();

  const clean = event.text.replaceAll(`<@${personaId}>`, "").trim();
  const operators = slackOperatorIds();
  const reply = await handleMarcTurn({
    text: clean,
    isOperator: operators.includes(event.user),
    operatorsConfigured: operators.length > 0,
    pendingQuestion: pendingByChannel.get(event.channel) ?? null,
  });
  pendingByChannel.set(event.channel, reply.asked);
  await say({
    text: toSlackMrkdwn(reply.text),
    thread_ts: event.thread_ts,
  });
  if (reply.later) {
    const follow = await reply.later();
    pendingByChannel.set(event.channel, follow.asked);
    await say({
      text: toSlackMrkdwn(follow.text),
      thread_ts: event.thread_ts,
    });
  }
});

let announcing = false;

async function announcePending() {
  const channel = process.env.OPS_SLACK_CHANNEL_ID?.trim();
  if (!channel || announcing) return;
  announcing = true;
  try {
    const pending = await listUnannouncedApprovals();
    for (const approval of pending) {
      await app.client.chat.postMessage({
        channel,
        text: toSlackMrkdwn(marcApprovalPing(approval)),
      });
      await markApprovalSlackAnnounced(approval.id);
    }
  } catch (error) {
    console.error("[marc] could not post a pending approval", error);
  } finally {
    announcing = false;
  }
}

async function main() {
  await app.start();
  console.log(
    "Marc is connected. Stop the slack_bot Marc worker if it is also using this app token.",
  );
  if (slackOperatorIds().length === 0) {
    console.log("SUPER_ADMIN_USER_IDS is empty, so Marc will not send anything.");
  }
  await announcePending();
  setInterval(() => {
    void announcePending();
    void maybePostStandup();
  }, 45_000);
}

let standupDay = "";

async function maybePostStandup() {
  const channel = process.env.OPS_SLACK_CHANNEL_ID?.trim();
  if (!channel) return;
  const timeZone = process.env.TIMEZONE || "Africa/Nairobi";
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  if (Number(hour) < 8) return;
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (standupDay === day) return;
  standupDay = day;
  try {
    const text = await buildDailyStandup();
    await app.client.chat.postMessage({ channel, text: toSlackMrkdwn(text) });
  } catch (error) {
    standupDay = "";
    console.error("[marc] standup failed", error);
  }
}

main().catch((error) => {
  console.error("[marc] failed to start", error);
  process.exit(1);
});
