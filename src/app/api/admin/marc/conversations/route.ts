import { getAdminSession } from "@/lib/auth/session";
import {
  listMarcConversations,
  slackDeepLink,
} from "@/lib/ops/marc-conversations-repository";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const conversations = await listMarcConversations(48);
    return NextResponse.json({
      conversations: conversations.map((row) => ({
        id: row.id,
        title: row.title,
        preview: row.preview,
        messageCount: row.messageCount,
        lastMessageAt: row.lastMessageAt,
        slackChannelId: row.slackChannelId,
        slackContinueUrl: row.slackChannelId ? slackDeepLink(row.slackChannelId) : null,
        source: row.slackChannelId ? "slack" : "admin",
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load conversations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}