import { DurableObject } from "cloudflare:workers";
import { runAgencyAlertDigest } from "@/lib/admin/run-agency-alert-digest";
import { runContentDailyDigest } from "@/lib/content-calendar/run-daily-digest";
import { queueDueFollowUps } from "@/lib/growth/outreach-run";
import { runDailyOutreach, zonedDayKey, zonedHour } from "@/lib/ops/daily-outreach";
import { postOpsToSlack } from "@/lib/ops/slack-post";
import { formatMarcCompanyBrief } from "@/lib/ops/company-brief";
import { buildDailyStandup } from "@/lib/ops/daily-standup";
import { listUnannouncedApprovals, markApprovalSlackAnnounced } from "@/lib/ops/approvals";
import { handleMarcTurn, marcApprovalPing } from "@/lib/ops/slack-ops";
import { slackOperatorIds, type PendingQuestion } from "@/lib/ops/slack-intent";
import { toSlackMrkdwn } from "@/lib/ops/slack-mrkdwn";

type MarcEnv = Record<string, unknown>;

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

const seen = new Set<string>();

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

  constructor(ctx: DurableObject<MarcEnv>["ctx"], env: MarcEnv) {
    super(ctx, env);
    applyProcessEnv(env);
  }

  async fetch(request: Request): Promise<Response> {
    applyProcessEnv(this.env);
    const path = new URL(request.url).pathname;
    if (path.endsWith("/standup")) {
      await this.postStandup(true);
      return new Response("ok");
    }
    await this.ensureConnected();
    await this.queueFollowUps();
    await this.announcePending();
    await this.postStandup(false);
    await this.postOperatorBrief(false);
    await this.runDailyDrafts();
    await this.runContentDigest();
    await this.runAgencyAlerts();
    await this.ctx.storage.setAlarm(Date.now() + 60_000);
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
    } catch (error) {
      console.error("[marc] alarm failed", error);
    }
    await this.ctx.storage.setAlarm(Date.now() + 60_000);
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
      ws.addEventListener("close", () => {
        if (this.socket === ws) this.socket = null;
      });
      ws.addEventListener("error", () => {
        if (this.socket === ws) this.socket = null;
      });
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

    const key = event.client_msg_id ?? `${event.channel}:${event.ts}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (seen.size > 400) seen.clear();

    const operators = slackOperatorIds();
    const pending =
      (await this.ctx.storage.get<PendingQuestion>(`ask:${event.channel}`)) ?? null;
    const clean = event.text.replaceAll(`<@${personaId}>`, "").trim();
    const reply = await handleMarcTurn({
      text: clean,
      isOperator: operators.includes(event.user),
      operatorsConfigured: operators.length > 0,
      pendingQuestion: pending,
    });
    await this.rememberAsk(event.channel, reply.asked);
    await slackApi(token, "chat.postMessage", {
      channel: event.channel,
      text: toSlackMrkdwn(reply.text),
      thread_ts: event.thread_ts,
    });
    if (!reply.later) return;
    const follow = await reply.later();
    await this.rememberAsk(event.channel, follow.asked);
    await slackApi(token, "chat.postMessage", {
      channel: event.channel,
      text: toSlackMrkdwn(follow.text),
      thread_ts: event.thread_ts,
    });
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
    try {
      const text = await formatMarcCompanyBrief();
      const body = toSlackMrkdwn(text.length > 3_800 ? `${text.slice(0, 3_797)}…` : text);
      const ok = await postOpsToSlack(body);
      if (ok) await this.ctx.storage.put("operator-brief-day", day);
    } catch (error) {
      console.error("[marc] operator brief failed", error);
    }
  }

  private async postStandup(force: boolean): Promise<void> {
    const now = new Date();
    const { hour, day } = this.clock(now);
    if (!force && hour < 8) return;
    const posted = await this.ctx.storage.get<string>("standup-day");
    if (!force && posted === day) return;
    try {
      const text = await buildDailyStandup(now);
      const postedOk = await postOpsToSlack(text);
      if (postedOk) await this.ctx.storage.put("standup-day", day);
    } catch (error) {
      console.error("[marc] standup failed", error);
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
      const text = await runDailyOutreach();
      const posted = await postOpsToSlack(text);
      if (!posted) console.log("[marc] daily outreach ready", text.slice(0, 180));
      await this.ctx.storage.put("outreach-day", day);
      await this.ctx.storage.delete("outreach-retry");
    } catch (error) {
      console.error("[marc] daily outreach failed", error);
      await this.ctx.storage.put("outreach-retry", Date.now() + 30 * 60 * 1000);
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
      const result = await runAgencyAlertDigest();
      if (!result.ok) throw new Error(result.error);
      await this.ctx.storage.put("agency-alerts-day", day);
      await this.ctx.storage.delete("agency-alerts-retry");
    } catch (error) {
      console.error("[marc] agency alerts failed", error);
      await this.ctx.storage.put("agency-alerts-retry", Date.now() + 30 * 60 * 1000);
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
      const result = await runContentDailyDigest();
      if (!result.ok) throw new Error(result.error);
      await this.ctx.storage.put("content-digest-day", day);
      await this.ctx.storage.delete("content-digest-retry");
    } catch (error) {
      console.error("[marc] content digest failed", error);
      await this.ctx.storage.put("content-digest-retry", Date.now() + 30 * 60 * 1000);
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
      await queueDueFollowUps(8);
      await this.ctx.storage.put("followup-day", day);
      await this.ctx.storage.delete("followup-retry");
    } catch (error) {
      console.error("[marc] follow-up queue failed", error);
      await this.ctx.storage.put("followup-retry", Date.now() + 30 * 60 * 1000);
    }
  }

  private async announcePending(): Promise<void> {
    const pending = await listUnannouncedApprovals();
    for (const approval of pending) {
      const posted = await postOpsToSlack(marcApprovalPing(approval));
      if (posted) await markApprovalSlackAnnounced(approval.id);
    }
  }
}
