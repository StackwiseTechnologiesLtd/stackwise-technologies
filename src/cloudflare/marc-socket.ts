import { DurableObject } from "cloudflare:workers";
import {
  appendMarcMessage,
  claimInboundSlackMessage,
  findOrCreateSlackConversation,
} from "@/lib/ops/marc-conversations-repository";
import { postOpsToSlack, postSlackMessage } from "@/lib/ops/slack-post";
import { handleMarcTurn, marcApprovalPing } from "@/lib/ops/slack-ops";
import { expireEmmaRequests } from "@/lib/ops/emma-bridge/repository";
import { slackOperatorIds, type PendingQuestion } from "@/lib/ops/slack-intent";
import { toSlackMrkdwn } from "@/lib/ops/slack-mrkdwn";
import { zonedDayKey, zonedHour } from "@/lib/ops/zoned-time";

// Daily-job modules are dynamic-imported inside their gated tick paths so
// the alarm's cold-start graph stays limited to Slack handling. The
// jobs run once a day; parsing their graphs every isolate start is waste.

type MarcEnv = Record<string, unknown>;

// Neon Free quota guard: every job below hits Neon, and Neon only scales to
// zero after ~5 idle minutes. Retries/sweeps must be spaced hours apart or
// the DB never sleeps and burns its 100 CU-hr/month allowance.
const JOB_RETRY_MS = 2 * 60 * 60_000;
const ANNOUNCE_SWEEP_MS = 6 * 60 * 60_000;
// Alarm cadence: all jobs are day-gated (>=08:00, 2h retries, 6h sweep) and
// Slack messages are event-driven over the socket, so a 60s tick only bought
// faster reconnect after a socket drop. 5 min tick + close-triggered alarm
// keeps reconnect fast without 1,440 DO wakes/day. Daily jobs may start up
// to 5 min after 08:00.
const TICK_MS = 5 * 60_000;

type SlackEvent = {
  type?: string;
  user?: string;
  text?: string;
  channel?: string;
  channel_type?: string;
  subtype?: string;
  ts?: string;
  thread_ts?: string;
  client_msg_id?: string;
};

function applyProcessEnv(env: MarcEnv) {
  const target = process.env as Record<string, string | undefined>;
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string" && value) target[key] = value;
  }
}

async function slackApi(
  token: string,
  method: string,
  body: Record<string, unknown>,
): Promise<boolean> {
  const response = await fetch(`https://slack.com/api/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as { ok?: boolean; error?: string };
  if (!payload.ok) {
    console.error(`[marc] slack ${method}`, payload.error ?? response.status);
    return false;
  }
  return true;
}

export class MarcSocket extends DurableObject<MarcEnv> {
  private socket: WebSocket | null = null;
  private connecting = false;
  private lastCloseReconnectAt = 0;

  constructor(ctx: DurableObject<MarcEnv>["ctx"], env: MarcEnv) {
    super(ctx, env);
    applyProcessEnv(env);
  }

  async fetch(request: Request): Promise<Response> {
    applyProcessEnv(this.env);
    const path = new URL(request.url).pathname;
    if (path.endsWith("/emma-pending")) {
      // Emma bridge pending flag in DO storage: idle polls never query Neon.
      if (request.method === "POST") {
        const body = (await request.json().catch(() => null)) as {
          pending?: unknown;
        } | null;
        await this.ctx.storage.put("emma_pending", body?.pending === true);
        return Response.json({ pending: body?.pending === true });
      }
      const pending =
        (await this.ctx.storage.get<boolean>("emma_pending")) ?? false;
      return Response.json({ pending });
    }
    if (path.endsWith("/standup")) {
      await this.postStandup(true);
      return new Response("ok");
    }
    try {
      await this.ensureConnected();
      await this.queueFollowUps();
      await this.announcePending();
      await this.postStandup(false);
      await this.postOperatorBrief(false);
      await this.runDailyDrafts();
      await this.runContentDigest();
      await this.runAgencyAlerts();
    } finally {
      // Alarm is the only tick driver (no cron) — always keep the chain alive.
      await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
    }
    return new Response(this.socket?.readyState === WebSocket.OPEN ? "connected" : "connecting");
  }

  async alarm(): Promise<void> {
    applyProcessEnv(this.env);
    try {
      await this.ensureConnected();
      await this.queueFollowUps();
      await this.announcePending();
      await this.postStandup(false);
      await this.postOperatorBrief(false);
      await this.runDailyDrafts();
      await this.runContentDigest();
      await this.runAgencyAlerts();
      await this.expireEmmaBridgeRequests();
    } catch (error) {
      console.error("[marc] alarm failed", error);
    }
    await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
  }

  private async expireEmmaBridgeRequests(): Promise<void> {
    const pending =
      (await this.ctx.storage.get<boolean>("emma_pending")) ?? false;
    if (!pending) return;
    await expireEmmaRequests();
  }

  private async expireEmmaBridgeRequests(): Promise<void> {
    const pending =
      (await this.ctx.storage.get<boolean>("emma_pending")) ?? false;
    if (!pending) return;
    await expireEmmaRequests();
  }

  private token(): string | undefined {
    return process.env.MARC_SLACK_USER_TOKEN?.trim();
  }

  private async ensureConnected(): Promise<void> {
    if (this.socket?.readyState === WebSocket.OPEN || this.connecting) return;
    const appToken = process.env.MARC_SLACK_APP_TOKEN?.trim();
    if (!appToken || !this.token() || !process.env.MARC_PERSONA_USER_ID?.trim()) {
      console.error("[marc] missing Slack tokens on the Worker");
      return;
    }
    this.connecting = true;
    try {
      const opened = await fetch("https://slack.com/api/apps.connections.open", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${appToken}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });
      const payload = (await opened.json()) as { ok?: boolean; url?: string; error?: string };
      if (!payload.ok || !payload.url) {
        console.error("[marc] socket open failed", payload.error ?? opened.status);
        return;
      }
      const socketUrl = payload.url.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
      const upgraded = (await fetch(socketUrl, {
        headers: { Upgrade: "websocket" },
      })) as Response & { webSocket?: WebSocket };
      const ws = upgraded.webSocket;
      if (!ws) {
        console.error("[marc] socket upgrade failed");
        return;
      }
      (ws as WebSocket & { accept(): void }).accept();
      this.socket = ws;
      ws.addEventListener("message", (event) => {
        this.ctx.waitUntil(this.onSocketMessage(ws, event.data));
      });
      const onDrop = () => {
        if (this.socket !== ws) return;
        this.socket = null;
        // Reconnect soon instead of waiting for the 5 min tick; guard
        // against a close loop hammering Slack (min 60s between tries).
        const now = Date.now();
        if (now - this.lastCloseReconnectAt >= 60_000) {
          this.lastCloseReconnectAt = now;
          void this.ctx.storage.setAlarm(now + 10_000);
        }
      };
      ws.addEventListener("close", onDrop);
      ws.addEventListener("error", onDrop);
      console.log("[marc] socket connected");
    } catch (error) {
      const message = error instanceof Error ? error.message : "connect failed";
      console.error("[marc] socket connect failed", message.replace(/wss?:\/\/\S+/g, "[socket]"));
    } finally {
      this.connecting = false;
    }
  }

  private async onSocketMessage(ws: WebSocket, data: unknown): Promise<void> {
    let body: {
      envelope_id?: string;
      type?: string;
      payload?: { event?: SlackEvent };
    };
    try {
      const text = typeof data === "string" ? data : new TextDecoder().decode(data as ArrayBuffer);
      body = JSON.parse(text) as typeof body;
    } catch {
      return;
    }
    if (body.envelope_id) {
      ws.send(JSON.stringify({ envelope_id: body.envelope_id }));
    }
    if (body.type === "disconnect") {
      ws.close();
      if (this.socket === ws) this.socket = null;
      return;
    }
    const event = body.payload?.event;
    if (!event || event.type !== "message") return;
    await this.handleSlackMessage(event);
  }

  private async handleSlackMessage(event: SlackEvent): Promise<void> {
    const personaId = process.env.MARC_PERSONA_USER_ID?.trim();
    const token = this.token();
    if (!personaId || !token || !event.user || !event.channel || !event.ts || !event.text) return;
    if (event.user === personaId) return;
    if (event.subtype && event.subtype !== "file_share") return;

    const isDm = event.channel_type === "im" || event.channel.startsWith("D");
    const mentioned = event.text.includes(`<@${personaId}>`) || /\bmarc\b/i.test(event.text);
    if (!isDm && !mentioned) return;

    const claimed = await claimInboundSlackMessage({
      channelId: event.channel,
      messageTs: event.ts,
      clientMsgId: event.client_msg_id,
    });
    if (!claimed) return;

    const conversation = await findOrCreateSlackConversation({
      channelId: event.channel,
      threadTs: event.thread_ts,
    });

    const operators = slackOperatorIds();
    const pending =
      (await this.ctx.storage.get<PendingQuestion>(`ask:${event.channel}`)) ?? null;
    const clean = event.text.replaceAll(`<@${personaId}>`, "").trim();

    if (conversation) {
      await appendMarcMessage({
        conversationId: conversation.id,
        role: "user",
        source: "slack",
        body: clean,
        slackChannelId: event.channel,
        slackMessageTs: event.ts,
        slackClientMsgId: event.client_msg_id,
      });
    }

    const reply = await handleMarcTurn({
      text: clean,
      isOperator: operators.includes(event.user),
      operatorsConfigured: operators.length > 0,
      pendingQuestion: pending,
    });
    await this.rememberAsk(event.channel, reply.asked);
    const replyDedupe = `marc_reply:${event.channel}:${event.ts}:0`;
    const posted = await postSlackMessage({
      token,
      channel: event.channel,
      text: reply.text,
      threadTs: event.thread_ts,
      dedupeKey: replyDedupe,
      deliveryKind: "marc_reply",
      conversationId: conversation?.id,
    });
    if (conversation && posted.ok && posted.messageTs && !posted.skippedDuplicate) {
      await appendMarcMessage({
        conversationId: conversation.id,
        role: "marc",
        source: "slack",
        body: reply.text,
        slackChannelId: event.channel,
        slackMessageTs: posted.messageTs,
      });
    }
    if (!reply.later) return;
    const follow = await reply.later();
    await this.rememberAsk(event.channel, follow.asked);
    const followDedupe = `marc_reply:${event.channel}:${event.ts}:1`;
    const followPost = await postSlackMessage({
      token,
      channel: event.channel,
      text: follow.text,
      threadTs: event.thread_ts,
      dedupeKey: followDedupe,
      deliveryKind: "marc_reply",
      conversationId: conversation?.id,
    });
    if (conversation && followPost.ok && followPost.messageTs && !followPost.skippedDuplicate) {
      await appendMarcMessage({
        conversationId: conversation.id,
        role: "marc",
        source: "slack",
        body: follow.text,
        slackChannelId: event.channel,
        slackMessageTs: followPost.messageTs,
      });
    }
  }

  private async rememberAsk(channel: string, asked: PendingQuestion): Promise<void> {
    const key = `ask:${channel}`;
    if (asked) await this.ctx.storage.put(key, asked);
    else await this.ctx.storage.delete(key);
  }

  private clock(now = new Date()): { hour: number; day: string } {
    const timeZone = process.env.TIMEZONE || "Africa/Nairobi";
    return { hour: zonedHour(now, timeZone), day: zonedDayKey(now, timeZone) };
  }

  private async postOperatorBrief(force: boolean): Promise<void> {
    const { hour, day } = this.clock();
    if (!force && hour < 8) return;
    const posted = await this.ctx.storage.get<string>("operator-brief-day");
    if (!force && posted === day) return;
    const retryAt = await this.ctx.storage.get<number>("operator-brief-retry");
    if (!force && retryAt && Date.now() < retryAt) return;
    try {
      const { formatMarcCompanyBrief } = await import("@/lib/ops/company-brief");
      const text = await formatMarcCompanyBrief();
      const body = toSlackMrkdwn(text.length > 3_800 ? `${text.slice(0, 3_797)}…` : text);
      const briefResult = await postOpsToSlack(body, {
        dedupeKey: `operator_brief:${day}`,
        deliveryKind: "operator_brief",
        dayKey: day,
      });
      if (briefResult.sent || briefResult.skippedDuplicate) {
        await this.ctx.storage.put("operator-brief-day", day);
        await this.ctx.storage.delete("operator-brief-retry");
      } else {
        await this.ctx.storage.put("operator-brief-retry", Date.now() + JOB_RETRY_MS);
      }
    } catch (error) {
      console.error("[marc] operator brief failed", error);
      await this.ctx.storage.put("operator-brief-retry", Date.now() + JOB_RETRY_MS);
    }
  }

  private async postStandup(force: boolean): Promise<void> {
    const now = new Date();
    const { hour, day } = this.clock(now);
    if (!force && hour < 8) return;
    const posted = await this.ctx.storage.get<string>("standup-day");
    if (!force && posted === day) return;
    const retryAt = await this.ctx.storage.get<number>("standup-retry");
    if (!force && retryAt && Date.now() < retryAt) return;
    try {
      const { buildDailyStandup } = await import("@/lib/ops/daily-standup");
      const text = await buildDailyStandup(now);
      const standupResult = await postOpsToSlack(text, {
        dedupeKey: `standup:${day}`,
        deliveryKind: "standup",
        dayKey: day,
      });
      if (standupResult.sent || standupResult.skippedDuplicate) {
        await this.ctx.storage.put("standup-day", day);
        await this.ctx.storage.delete("standup-retry");
      } else {
        await this.ctx.storage.put("standup-retry", Date.now() + JOB_RETRY_MS);
      }
    } catch (error) {
      console.error("[marc] standup failed", error);
      await this.ctx.storage.put("standup-retry", Date.now() + JOB_RETRY_MS);
    }
  }

  private async runDailyDrafts(): Promise<void> {
    const { hour, day } = this.clock();
    if (hour < 8) return;
    const done = await this.ctx.storage.get<string>("outreach-day");
    if (done === day) return;
    const retryAt = await this.ctx.storage.get<number>("outreach-retry");
    if (retryAt && Date.now() < retryAt) return;
    try {
      const { runDailyOutreach } = await import("@/lib/ops/daily-outreach");
      const text = await runDailyOutreach();
      const outreachResult = await postOpsToSlack(text, {
        dedupeKey: `daily_outreach:${day}`,
        deliveryKind: "daily_outreach",
        dayKey: day,
      });
      if (!outreachResult.sent && !outreachResult.skippedDuplicate) {
        console.log("[marc] daily outreach ready", text.slice(0, 180));
      }
      if (outreachResult.sent || outreachResult.skippedDuplicate) {
        await this.ctx.storage.put("outreach-day", day);
      } else {
        await this.ctx.storage.put("outreach-retry", Date.now() + JOB_RETRY_MS);
        return;
      }
      await this.ctx.storage.delete("outreach-retry");
    } catch (error) {
      console.error("[marc] daily outreach failed", error);
      await this.ctx.storage.put("outreach-retry", Date.now() + JOB_RETRY_MS);
    }
  }

  private async runAgencyAlerts(): Promise<void> {
    const { hour, day } = this.clock();
    if (hour < 8) return;
    const done = await this.ctx.storage.get<string>("agency-alerts-day");
    if (done === day) return;
    const retryAt = await this.ctx.storage.get<number>("agency-alerts-retry");
    if (retryAt && Date.now() < retryAt) return;
    try {
      const { runAgencyAlertDigest } = await import("@/lib/admin/run-agency-alert-digest");
      const result = await runAgencyAlertDigest();
      if (!result.ok) throw new Error(result.error);
      await this.ctx.storage.put("agency-alerts-day", day);
      await this.ctx.storage.delete("agency-alerts-retry");
    } catch (error) {
      console.error("[marc] agency alerts failed", error);
      await this.ctx.storage.put("agency-alerts-retry", Date.now() + JOB_RETRY_MS);
    }
  }

  private async runContentDigest(): Promise<void> {
    const { hour, day } = this.clock();
    if (hour < 8) return;
    const done = await this.ctx.storage.get<string>("content-digest-day");
    if (done === day) return;
    const retryAt = await this.ctx.storage.get<number>("content-digest-retry");
    if (retryAt && Date.now() < retryAt) return;
    try {
      const { runContentDailyDigest } = await import("@/lib/content-calendar/run-daily-digest");
      const result = await runContentDailyDigest();
      if (!result.ok) throw new Error(result.error);
      await this.ctx.storage.put("content-digest-day", day);
      await this.ctx.storage.delete("content-digest-retry");
    } catch (error) {
      console.error("[marc] content digest failed", error);
      await this.ctx.storage.put("content-digest-retry", Date.now() + JOB_RETRY_MS);
    }
  }

  private async queueFollowUps(): Promise<void> {
    const { hour, day } = this.clock();
    if (hour < 8) return;
    const done = await this.ctx.storage.get<string>("followup-day");
    if (done === day) return;
    const retryAt = await this.ctx.storage.get<number>("followup-retry");
    if (retryAt && Date.now() < retryAt) return;
    try {
      const { queueDueFollowUps } = await import("@/lib/growth/outreach-run");
      await queueDueFollowUps(8);
      await this.ctx.storage.put("followup-day", day);
      await this.ctx.storage.delete("followup-retry");
    } catch (error) {
      console.error("[marc] follow-up queue failed", error);
      await this.ctx.storage.put("followup-retry", Date.now() + JOB_RETRY_MS);
    }
  }

  private async announcePending(): Promise<void> {
    // Safety sweep only: requestOperatorApproval pings Marc at creation.
    // This catches approvals whose creation-time ping failed; worst-case
    // ping lag for those is the sweep interval (6h). Checking more often
    // keeps Neon awake and exhausts the free CU-hour quota.
    const lastChecked = await this.ctx.storage.get<number>("announce-pending-checked-at");
    if (lastChecked && Date.now() - lastChecked < ANNOUNCE_SWEEP_MS) return;
    await this.ctx.storage.put("announce-pending-checked-at", Date.now());
    const { listUnannouncedApprovals, markApprovalSlackAnnounced } =
      await import("@/lib/ops/approvals");
    const pending = await listUnannouncedApprovals();
    for (const approval of pending) {
      const pingResult = await postOpsToSlack(marcApprovalPing(approval), {
        dedupeKey: `approval_slack:${approval.id}`,
        deliveryKind: "approval_ping",
      });
      if (pingResult.sent || pingResult.skippedDuplicate) {
        await markApprovalSlackAnnounced(approval.id);
      }
    }
  }
}
