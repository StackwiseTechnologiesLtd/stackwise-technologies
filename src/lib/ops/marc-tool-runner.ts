import type { MarcToolDefinition } from "@/lib/ops/marc-tool-definition";
import { marcContractForIntent } from "@/lib/ops/marc-tool-contracts";
import type { MarcReply } from "@/lib/ops/marc-reply";
import type { MarcIntent, PendingQuestion } from "@/lib/ops/slack-intent";

/** CMND `runCmd` / Activepieces `runAsyncAction` context. */
export type MarcToolRunContext = {
  intent: MarcIntent;
  text: string;
  pendingQuestion: PendingQuestion;
  context?: string;
  approvalVia: "slack" | "admin";
  toolActionId?: string;
  /** Structured arguments from a tool invoke (remote/extension tools read these). */
  arguments?: Record<string, unknown>;
  /** Admin conversation the turn belongs to (Emma bridge enqueue target). */
  conversationId?: string | null;
  /** Admin session email (Emma bridge requested_by / auth boundary). */
  adminEmail?: string | null;
  /** Stored user message id (Emma bridge idempotency key). */
  userMessageId?: string | null;
};

export type MarcToolRunner = (ctx: MarcToolRunContext) => Promise<MarcReply>;

export type RegisteredMarcTool = MarcToolDefinition & {
  /** Callable implementation — must match registry `id`. */
  run: MarcToolRunner;
};

export function defineMarcTool(definition: MarcToolDefinition, run: MarcToolRunner): RegisteredMarcTool {
  return { ...definition, run };
}

export type MarcToolRunnerMap = Record<string, MarcToolRunner>;

export async function runMarcRegistryAction(
  ctx: MarcToolRunContext,
  runners: MarcToolRunnerMap,
): Promise<MarcReply | null> {
  const contract = marcContractForIntent(ctx.intent);
  if (!contract) return null;
  const actionId = ctx.toolActionId ?? contract.id;
  const run = runners[actionId];
  if (!run) return null;
  return run(ctx);
}