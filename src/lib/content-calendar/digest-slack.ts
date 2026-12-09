import { slackOperatorIds } from "@/lib/ops/slack-intent";
import { toSlackMrkdwn } from "@/lib/ops/slack-mrkdwn";

async function slackApi(
  token: string,
  method: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; channelId?: string; error?: string }> {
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
    channel?: { id?: string };
  };
  if (!payload.ok) {
    return { ok: false, error: payload.error ?? String(response.status) };
  }
  return { ok: true, channelId: payload.channel?.id };
}

async function deliveryChannels(token: string): Promise<string[]> {
  const channel = process.env.OPS_SLACK_CHANNEL_ID?.trim();
  if (channel) return [channel];

  const channels: string[] = [];
  for (const user of slackOperatorIds()) {
    const opened = await slackApi(token, "conversations.open", { users: user });
    if (opened.ok && opened.channelId) channels.push(opened.channelId);
    else console.error("[content-digest] slack dm", opened.error ?? "no channel");
  }
  return channels;
}

/** Posts the brief to the ops channel, or to each operator's DM when no channel is set. */
export async function postContentDigestToSlack(text: string): Promise<boolean> {
  const token = process.env.MARC_SLACK_USER_TOKEN?.trim();
  if (!token || !text.trim()) return false;
  const channels = await deliveryChannels(token);
  if (channels.length === 0) return false;
  let posted = false;
  for (const channel of channels) {
    const result = await slackApi(token, "chat.postMessage", {
      channel,
      text: toSlackMrkdwn(text),
    });
    if (result.ok) posted = true;
    else console.error("[content-digest] slack post", result.error ?? "failed");
  }
  return posted;
}
