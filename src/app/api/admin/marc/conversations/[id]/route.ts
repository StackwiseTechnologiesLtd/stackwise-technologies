import { getAdminSession } from "@/lib/auth/session";
import {
  getMarcConversationWithMessages,
  slackDeepLink,
} from "@/lib/ops/marc-conversations-repository";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const payload = await getMarcConversationWithMessages(id);
    if (!payload) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({
      conversation: {
        ...payload.conversation,
        slackContinueUrl: payload.conversation.slackChannelId
          ? slackDeepLink(payload.conversation.slackChannelId)
          : null,
        source: payload.conversation.slackChannelId ? "slack" : "admin",
      },
      messages: payload.messages.map((message) => ({
        id: message.id,
        role: message.role,
        source: message.source,
        body: message.body,
        createdAt: message.createdAt,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load conversation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}