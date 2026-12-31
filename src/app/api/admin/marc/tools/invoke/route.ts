import { getAdminSession } from "@/lib/auth/session";
import { invokeMarcIntent, invokeMarcTool } from "@/lib/ops/marc-tool-run";
import { findOrCreateAdminConversation } from "@/lib/ops/marc-conversations-repository";
import type { MarcIntent } from "@/lib/ops/slack-intent";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function pendingQuestion(value: unknown): "approval" | "followups" | null {
  if (value === "approval" || value === "followups") return value;
  return null;
}

/** Run one registry action (tool function) or a raw intent object. */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  if (!record) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const pending = pendingQuestion(record.pending);
  const conversationIdRaw =
    typeof record.conversationId === "string" ? record.conversationId.trim() : "";
  const conversation = await findOrCreateAdminConversation({
    conversationId: conversationIdRaw || null,
    adminEmail: session.email,
    title: "Admin chat",
  });
  const context = typeof record.context === "string" ? record.context.trim().slice(0, 1500) : undefined;

  const intentRaw = record.intent;
  if (intentRaw && typeof intentRaw === "object" && !Array.isArray(intentRaw)) {
    const intent = intentRaw as MarcIntent;
    if (!intent.type || typeof intent.type !== "string") {
      return NextResponse.json({ error: "intent.type is required" }, { status: 400 });
    }
    const reply = await invokeMarcIntent(intent, {
      pendingQuestion: pending,
      context,
      via: "admin",
      conversationId: conversation?.id ?? null,
      adminEmail: session.email,
    });
    const follow = reply.later ? await reply.later() : null;
    return NextResponse.json({
      routing: "intent",
      intent,
      text: reply.text,
      asked: follow?.asked ?? reply.asked,
      follow: follow?.text ?? null,
    });
  }

  const actionId =
    typeof record.action === "string"
      ? record.action.trim()
      : typeof record.tool === "string"
        ? record.tool.trim()
        : "";
  if (!actionId) {
    return NextResponse.json(
      { error: "Provide action (tool id) or intent object" },
      { status: 400 },
    );
  }

  const args =
    record.arguments && typeof record.arguments === "object" && !Array.isArray(record.arguments)
      ? (record.arguments as Record<string, unknown>)
      : {};

  const reply = await invokeMarcTool({
    actionId,
    arguments: args,
    pendingQuestion: pending,
    context,
    via: "admin",
    conversationId: conversation?.id ?? null,
    adminEmail: session.email,
  });
  const follow = reply.later ? await reply.later() : null;
  return NextResponse.json({
    routing: "tool",
    action: actionId,
    arguments: args,
    text: reply.text,
    asked: follow?.asked ?? reply.asked,
    follow: follow?.text ?? null,
  });
}