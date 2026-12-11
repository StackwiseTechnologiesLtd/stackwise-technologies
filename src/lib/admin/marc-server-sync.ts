import type { MarcThread, MarcTurn } from "@/lib/admin/marc-home-threads";
import type {
  MarcConversationListItem,
  MarcConversationRow,
  MarcMessageRow,
} from "@/lib/ops/marc-conversations-repository";
import { slackDeepLink } from "@/lib/ops/marc-conversations-repository";
import type { PendingQuestion } from "@/lib/ops/slack-intent";

export function marcThreadFromServer(
  conversation: MarcConversationRow,
  messages?: MarcMessageRow[],
): MarcThread {
  const turns: MarcTurn[] = (messages ?? []).map((message) => ({
    role: message.role === "user" ? "you" : "marc",
    text: message.body,
  }));
  return {
    id: conversation.id,
    title: conversation.title,
    turns,
    asked: null as PendingQuestion,
    favorite: false,
    channel: conversation.slackChannelId ? "slack" : "admin",
    slackContinueUrl: conversation.slackChannelId
      ? slackDeepLink(conversation.slackChannelId)
      : null,
    serverConversationId: conversation.id,
  };
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isServerConversationId(id: string): boolean {
  return UUID_RE.test(id);
}

export function serverConversationPreview(item: MarcConversationListItem): string {
  const line = item.preview?.trim().split(/\n/).find(Boolean) ?? "";
  if (line) return line.length > 120 ? `${line.slice(0, 117)}…` : line;
  return item.messageCount > 0 ? `${item.messageCount} messages` : "No messages yet";
}

export function slackContinueHref(conversation: {
  slackChannelId: string | null;
}): string | null {
  if (!conversation.slackChannelId) return null;
  return slackDeepLink(conversation.slackChannelId);
}