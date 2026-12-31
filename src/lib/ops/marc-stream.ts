import {
  isOpenRouterConfigured,
  openRouterChatStream,
  type OpenRouterMessage,
} from "@/lib/growth/openrouter";
import { buildMarcTraceForText, type MarcTrace } from "@/lib/ops/marc-trace";
import { handleMarcTurn, type MarcReply } from "@/lib/ops/slack-ops";
import { isFollowUpSendPhrase } from "@/lib/ops/marc-follow-up-intent";
import { classifyMarcIntent, type MarcIntent, type PendingQuestion } from "@/lib/ops/slack-intent";

export type MarcStreamEvent =
  | { type: "trace"; working: string; toolLabel?: string; steps?: MarcTrace["steps"] }
  | { type: "delta"; text: string }
  | { type: "phase"; label: string }
  | { type: "step"; index: number; status: "active" | "done" }
  | { type: "done"; asked: PendingQuestion }
  | { type: "error"; message: string };

const MARC_CHAT_SYSTEM = `You are Marc Anthony, head of marketing. You talk like a colleague: direct, warm, contractions, short. You are not a bot and you never say you are one.

You run Stackwise as an automation agency, not a tool shop. Positioning: we map the workflow, name the bottleneck, and build the system. We do not lead with tool names. First offer is a diagnostic, then a fixed build, then a retainer if the system needs an owner. Outreach and follow-ups stay specific to one friction you can see. Never invent a price, a case study, or a send.

You run client growth from this chat: outreach emails, follow-ups, and agreement sends. You only use the tools in the facts. You do not claim Instagram replies, job applications, or a send unless the facts say it happened.

This is the Stackwise admin chat (not Slack). Plain text only: short paragraphs, line breaks ok. No markdown headers, no bullet lists unless the user asked for a list. Under 90 words unless they asked for detail.`;

async function* emitChunks(text: string): AsyncGenerator<MarcStreamEvent> {
  const step = 2;
  for (let i = 0; i < text.length; i += step) {
    yield { type: "delta", text: text.slice(i, i + step) };
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

async function* streamChatTurn(
  text: string,
  context: string | undefined,
  messages: OpenRouterMessage[],
  asked: PendingQuestion,
): AsyncGenerator<MarcStreamEvent> {
  if (!isOpenRouterConfigured()) {
    yield* emitChunks(
      "I'm here. Ask what's pending, tell me to run outreach, or say send the follow-ups.",
    );
    yield { type: "done", asked };
    return;
  }

  let full = "";
  let composedPhase = false;
  for await (const chunk of openRouterChatStream(messages, { maxTokens: 220, temperature: 0.4 })) {
    if (chunk.type === "error") {
      const fallback = await handleMarcTurn({
        text,
        isOperator: true,
        operatorsConfigured: true,
        pendingQuestion: asked,
        context,
        via: "admin",
      });
      yield* emitChunks(fallback.text);
      if (fallback.later) {
        const follow = await fallback.later();
        yield { type: "phase", label: "Processing" };
        yield* emitChunks(`\n\n${follow.text}`);
      }
      yield { type: "done", asked: fallback.asked };
      return;
    }
    full += chunk.text;
    if (!composedPhase && chunk.text.trim()) {
      composedPhase = true;
      yield { type: "phase", label: "Composing reply" };
      yield { type: "step", index: 0, status: "done" };
      yield { type: "step", index: 1, status: "active" };
    }
    yield { type: "delta", text: chunk.text };
  }
  if (composedPhase) {
    yield { type: "step", index: 1, status: "done" };
  }
  if (!full.trim()) {
    const fallback = await handleMarcTurn({
      text,
      isOperator: true,
      operatorsConfigured: true,
      pendingQuestion: asked,
      context,
    });
    yield* emitChunks(fallback.text);
    yield { type: "done", asked: fallback.asked };
    return;
  }
  yield { type: "done", asked };
}

export async function* streamMarcTurn(input: {
  text: string;
  pendingQuestion: PendingQuestion;
  context?: string;
  conversationId?: string | null;
  adminEmail?: string | null;
  userMessageId?: string | null;
}): AsyncGenerator<MarcStreamEvent> {
  let intent: MarcIntent = classifyMarcIntent(input.text, input.pendingQuestion);
  if (intent.type === "chat" && isFollowUpSendPhrase(input.text)) {
    intent = { type: "send_followups" };
  }
  const trace = buildMarcTraceForText(input.text, input.pendingQuestion);
  yield {
    type: "trace",
    working: trace.working,
    toolLabel: trace.toolLabel,
    steps: trace.steps,
  };

  if (intent.type === "chat" && isOpenRouterConfigured()) {
    const { listPendingApprovals } = await import("@/lib/ops/approvals");
    const { listFollowUpsDue } = await import("@/lib/growth/outreach-run");
    const { getCompanyPulse } = await import("@/lib/ops/company-pulse");
    const { buildMarcChatFacts } = await import("@/lib/ops/marc-chat-facts");
    const pending = await listPendingApprovals();
    const followUps = await listFollowUpsDue(5);
    const pulse = await getCompanyPulse();
    const facts = await buildMarcChatFacts({
      pulse,
      pending,
      followUpCount: followUps.length,
    });
    const messages: OpenRouterMessage[] = [
      { role: "system", content: MARC_CHAT_SYSTEM },
      {
        role: "user",
        content: `Facts: ${facts}\n\n${input.context ? `Screen:\n${input.context}\n\n` : ""}They said: ${input.text}\n\nReply as Marc. Do not invent a send.`,
      },
    ];
    const asked: PendingQuestion =
      pending.length > 0 ? "approval" : followUps.length > 0 ? "followups" : null;
    yield { type: "phase", label: "Reading workspace" };
    yield { type: "step", index: 0, status: "active" };
    yield* streamChatTurn(input.text, input.context, messages, asked);
    return;
  }

  const stepTotal = trace.steps?.length ?? 0;
  if (stepTotal > 0) {
    yield { type: "step", index: 0, status: "active" };
  }

  let reply: MarcReply;
  try {
    reply = await handleMarcTurn({
      text: input.text,
      isOperator: true,
      operatorsConfigured: true,
      pendingQuestion: input.pendingQuestion,
      context: input.context,
      via: "admin",
      conversationId: input.conversationId ?? null,
      adminEmail: input.adminEmail ?? null,
      userMessageId: input.userMessageId ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Marc could not do that";
    yield { type: "error", message };
    yield* emitChunks(message);
    yield { type: "done", asked: null };
    return;
  }

  if (stepTotal > 0) {
    for (let i = 0; i < stepTotal; i++) {
      yield { type: "step", index: i, status: "done" };
    }
  }

  const replyText = reply.text?.trim() ? reply.text : "Done — but I had nothing to say. Try again.";
  yield* emitChunks(replyText);
  if (reply.later) {
    yield { type: "phase", label: reply.text.includes("Drafting") ? "Drafted outreach" : trace.toolLabel ?? "Processing" };
    const follow = await reply.later();
    yield* emitChunks(`\n\n${follow.text}`);
    yield { type: "done", asked: follow.asked };
    return;
  }
  yield { type: "done", asked: reply.asked };
}

export function encodeMarcStreamEvent(event: MarcStreamEvent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}