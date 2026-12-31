import { resolveMarcToolCall, type MarcToolInvokeInput } from "@/lib/ops/marc-tool-invoke";
import { handleMarcTurn, type MarcReply } from "@/lib/ops/slack-ops";
import type { MarcIntent, PendingQuestion } from "@/lib/ops/slack-intent";

export type { MarcToolInvokeInput };

/** Structured tool invoke (LLM function mimic or admin API). */
export async function invokeMarcTool(input: MarcToolInvokeInput): Promise<MarcReply> {
  if (input.actionId.startsWith("ext_")) {
    return handleMarcTurn({
      text: input.text?.trim() || `tool:${input.actionId}`,
      isOperator: input.isOperator ?? true,
      operatorsConfigured: input.operatorsConfigured ?? true,
      pendingQuestion: input.pendingQuestion ?? null,
      context: input.context,
      via: input.via ?? "admin",
      intent: { type: "chat" },
      routing: "tool",
      toolActionId: input.actionId,
      toolArguments: input.arguments ?? {},
      conversationId: input.conversationId ?? null,
      adminEmail: input.adminEmail ?? null,
      userMessageId: input.userMessageId ?? null,
    });
  }
  const resolved = resolveMarcToolCall(input.actionId, input.arguments ?? {});
  if (!resolved.ok) {
    return { text: resolved.message, asked: null };
  }

  return handleMarcTurn({
    text: input.text?.trim() || `tool:${input.actionId}`,
    isOperator: input.isOperator ?? true,
    operatorsConfigured: input.operatorsConfigured ?? true,
    pendingQuestion: input.pendingQuestion ?? null,
    context: input.context,
    via: input.via ?? "admin",
    intent: resolved.intent,
    routing: "tool",
    toolActionId: input.actionId,
    toolArguments: input.arguments ?? {},
  });
}

/** Run a typed intent directly (skip NL and function parse). */
export async function invokeMarcIntent(
  intent: MarcIntent,
  input: {
    text?: string;
    pendingQuestion?: PendingQuestion;
    context?: string;
    isOperator?: boolean;
    operatorsConfigured?: boolean;
    via?: "slack" | "admin";
    conversationId?: string | null;
    adminEmail?: string | null;
    userMessageId?: string | null;
  } = {},
): Promise<MarcReply> {
  return handleMarcTurn({
    text: input.text?.trim() || `intent:${intent.type}`,
    isOperator: input.isOperator ?? true,
    operatorsConfigured: input.operatorsConfigured ?? true,
    pendingQuestion: input.pendingQuestion ?? null,
    context: input.context,
    via: input.via ?? "admin",
    intent,
    routing: "intent",
    conversationId: input.conversationId ?? null,
    adminEmail: input.adminEmail ?? null,
    userMessageId: input.userMessageId ?? null,
  });
}