import { slackOperatorIds } from "@/lib/ops/slack-intent";
import { toSlackMrkdwn } from "@/lib/ops/slack-mrkdwn";
import {
  recordMarcSlackDeliveryMeta,
  tryClaimMarcSlackDelivery,
} from "@/lib/ops/marc-conversations-repository";

export type SlackPostResult = {
  ok: boolean;
  channelId?: string;
  messageTs?: string;
  error?: string;
  skippedDuplicate?: boolean;
};

async function slackApi(
  token: string,
  method: string,
  body: Record<string, unknown>,
): Promise<{
  ok: boolean;
  channelId?: string;
  messageTs?: string;
  error?: string;
}> {
  const response = await fetch(`https://slack.com/api/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as {
    ok?: boolean;
    error?: string;
    channel?: string;
    ts?: string;
  };
  if (!payload.ok) {
    return { ok: false, error: payload.error ?? String(response.status) };
  }
  return {
    ok: true,
    channelId: payload.channel,
    messageTs: payload.ts,
  };
}

async function deliveryChannels(token: string): Promise<string[]> {
  const channel = process.env.OPS_SLACK_CHANNEL_ID?.trim();
  if (channel) return [channel];

  const channels: string[] = [];
  const seen = new Set<string>();
  for (const user of slackOperatorIds()) {
    const opened = await slackApi(token, "conversations.open", { users: user });
    if (opened.ok && opened.channelId && !seen.has(opened.channelId)) {
      seen.add(opened.channelId);
      channels.push(opened.channelId);
    } else if (!opened.ok) {
      console.error("[marc] slack dm", opened.error ?? "no channel");
    }
  }
  return channels;
}

export type PostOpsToSlackOptions = {
  /** When set, only one send per key (e.g. standup:2026-12-11). */
  dedupeKey?: string;
  deliveryKind?: string;
  dayKey?: string;
};

/**
 * Posts to the ops channel, or to each operator's DM when no channel is set.
 * With dedupeKey, skips send if this key was already delivered (Neon).
 */
export async function postOpsToSlack(
  text: string,
  options?: PostOpsToSlackOptions,
): Promise<boolean> {
  const token = process.env.MARC_SLACK_USER_TOKEN?.trim();
  if (!token || !text.trim()) return false;

  if (options?.dedupeKey) {
    const claimed = await tryClaimMarcSlackDelivery({
      dedupeKey: options.dedupeKey,
      deliveryKind: options.deliveryKind ?? "ops_broadcast",
      dayKey: options.dayKey ?? null,
      bodyPreview: text,
    });
    if (!claimed) {
      return true;
    }
  }

  const channels = await deliveryChannels(token);
  if (channels.length === 0) return false;

  const mrkdwn = toSlackMrkdwn(text);
  let posted = false;
  let firstTs: string | undefined;
  let firstChannel: string | undefined;

  for (const channel of channels) {
    const result = await slackApi(token, "chat.postMessage", {
      channel,
      text: mrkdwn,
    });
    if (result.ok) {
      posted = true;
      firstTs ??= result.messageTs;
      firstChannel ??= result.channelId ?? channel;
    } else {
      console.error("[marc] slack post", result.error ?? "failed");
    }
  }

  if (posted && options?.dedupeKey && firstChannel) {
    await recordMarcSlackDeliveryMeta(options.dedupeKey, {
      slackChannelId: firstChannel,
      slackMessageTs: firstTs,
    });
  }

  return posted;
}

export async function postSlackMessage(input: {
  token: string;
  channel: string;
  text: string;
  threadTs?: string;
  dedupeKey?: string;
  deliveryKind?: string;
  conversationId?: string;
}): Promise<SlackPostResult> {
  if (input.dedupeKey) {
    const claimed = await tryClaimMarcSlackDelivery({
      dedupeKey: input.dedupeKey,
      deliveryKind: input.deliveryKind ?? "marc_reply",
      bodyPreview: input.text,
      conversationId: input.conversationId,
    });
    if (!claimed) {
      return { ok: true, skippedDuplicate: true };
    }
  }

  const result = await slackApi(input.token, "chat.postMessage", {
    channel: input.channel,
    text: toSlackMrkdwn(input.text),
    thread_ts: input.threadTs,
  });

  if (result.ok && input.dedupeKey) {
    await recordMarcSlackDeliveryMeta(input.dedupeKey, {
      slackChannelId: result.channelId ?? input.channel,
      slackMessageTs: result.messageTs,
    });
  }

  return {
    ok: result.ok,
    channelId: result.channelId ?? input.channel,
    messageTs: result.messageTs,
    error: result.error,
  };
}