import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";
import {
  enqueueEmmaRequest,
  sha256Hex,
  type EmmaBridgeScope,
} from "@/lib/ops/emma-bridge/repository";
import {
  findOrCreateAdminConversation,
  getMarcConversationWithMessages,
} from "@/lib/ops/marc-conversations-repository";

export const askEmmaAction = createMarcPieceAction({
  definition: {
    id: "ask_emma",
    name: "Ask Emma",
    description:
      "Queue a deep/long task for Emma (separate Muse agent). Async: reply lands in this conversation minutes later. Admin chat only.",
    category: "ops",
    group: "emma_bridge",
    gate: "does",
    intents: ["ask_emma"],
    implementation: { module: "slack-ops", intent: "ask_emma" },
    examples: [
      "ask Emma to research our competitors",
      "get Emma to draft the proposal",
      "tool:ask_emma {\"prompt\":\"check the Neon burn\",\"scope\":\"report\"}",
    ],
    rules: [
      "Admin chat only; never enqueue from Slack.",
      "Scope report is the default. Scope act widens preparation, never approval: pushes, sends, spending and deletions still need Teddy's go-ahead.",
      "Never claim Emma has replied until her message lands in the conversation.",
    ],
    parameters: [
      {
        name: "prompt",
        type: "string",
        required: true,
        minLength: 3,
        maxLength: 4000,
        description: "The task for Emma, in Teddy's words.",
      },
      {
        name: "scope",
        type: "string",
        required: false,
        enum: ["report", "act"],
        description: "report (default): read/research/draft. act: also reversible internal work.",
      },
    ],
    requiresDatabase: true,
    longRunning: true,
  },
  run: async (ctx) => {
    if (ctx.approvalVia !== "admin" || !ctx.adminEmail) {
      return {
        text: "Emma requests only queue from the admin chat, not Slack. Ask me there and I'll send it to her.",
        asked: null,
      };
    }
    const intent = ctx.intent.type === "ask_emma" ? ctx.intent : null;
    const prompt = (
      intent?.prompt ??
      (typeof ctx.arguments?.prompt === "string" ? ctx.arguments.prompt : "")
    ).trim();
    const scopeRaw = intent?.scope ?? ctx.arguments?.scope;
    const scope: EmmaBridgeScope = scopeRaw === "act" ? "act" : "report";
    if (prompt.length < 3) {
      return { text: "What should I ask Emma to do?", asked: null };
    }

    try {
      let conversationId = ctx.conversationId ?? null;
      if (!conversationId) {
        const conversation = await findOrCreateAdminConversation({
          adminEmail: ctx.adminEmail,
          title: `Emma: ${prompt.slice(0, 60)}`,
        });
        conversationId = conversation?.id ?? null;
      }
      if (!conversationId) {
        return {
          text: "Couldn't queue that for Emma — database unavailable. Ask Emma directly.",
          asked: null,
        };
      }

      const thread = await getMarcConversationWithMessages(conversationId);
      const messages = (thread?.messages ?? []).slice(-10).map((message) => ({
        role: message.role,
        body: message.body.slice(0, 1000),
      }));

      const idempotencyKey = ctx.userMessageId
        ? `emma:${conversationId}:${ctx.userMessageId}`
        : `emma:${conversationId}:${await sha256Hex(
            `${prompt}\n${scope}\n${Math.floor(Date.now() / 60000)}`,
          )}`;

      const result = await enqueueEmmaRequest({
        conversationId,
        requestedBy: ctx.adminEmail,
        prompt,
        scope,
        context: {
          conversationTitle: thread?.conversation.title,
          source: "admin",
          messages,
        },
        idempotencyKey,
      });
      if (!result.ok) {
        return {
          text: "Emma's queue for this conversation is full (5 waiting). Let her clear some first — ask me 'Emma status'.",
          asked: null,
        };
      }
      return {
        text: result.duplicate
          ? "Already sent to Emma — that request is in her queue. I'll post her reply here."
          : `Sent to Emma (${scope === "act" ? "act scope; approvals still apply" : "report-only"}). She checks every few minutes; I'll post her reply here. Ask me 'Emma status' anytime.`,
        asked: null,
      };
    } catch {
      return {
        text: "Couldn't queue that for Emma — database unavailable. Ask Emma directly.",
        asked: null,
      };
    }
  },
});
