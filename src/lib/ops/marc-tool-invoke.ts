import type { AgencyProjectStatus } from "@/lib/agency/types";
import type { PipelineStatus } from "@/lib/growth/types";
import {
  validateMarcIntentFields,
  validateMarcToolArguments,
} from "@/lib/ops/marc-tool-contracts";
import { marcToolParametersJsonSchema, type MarcToolDefinition } from "@/lib/ops/marc-tool-definition";
import { MARC_TOOL_REGISTRY, marcToolById } from "@/lib/ops/marc-tool-registry";
import type { ApprovalTarget, MarcIntent, PendingQuestion } from "@/lib/ops/slack-intent";

/** Mimicked OpenAI / OpenRouter function call payload. */
export type MarcLlmToolCall = {
  name: string;
  arguments: Record<string, unknown>;
};

export type MarcToolInvokeInput = {
  actionId: string;
  arguments?: Record<string, unknown>;
  text?: string;
  pendingQuestion?: PendingQuestion;
  context?: string;
  isOperator?: boolean;
  operatorsConfigured?: boolean;
  via?: "slack" | "admin";
  conversationId?: string | null;
  adminEmail?: string | null;
  userMessageId?: string | null;
};

export type MarcResolveToolResult =
  | { ok: true; intent: MarcIntent; action: MarcToolDefinition }
  | { ok: false; message: string };

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asApprovalTarget(value: unknown): ApprovalTarget {
  const v = asString(value, "latest");
  if (v === "contract_send" || v === "outreach_send" || v === "linkedin_reply") return v;
  return "latest";
}

function asPipelineStage(value: unknown): PipelineStatus {
  const v = asString(value, "reviewed");
  const allowed = [
    "new",
    "reviewed",
    "outreach",
    "replied",
    "booked",
    "won",
    "lost",
    "not_a_fit",
  ] as const;
  return (allowed as readonly string[]).includes(v) ? (v as PipelineStatus) : "reviewed";
}

function asProjectStatus(value: unknown): AgencyProjectStatus {
  const v = asString(value, "active");
  const allowed = ["planned", "active", "blocked", "delivered", "archived"] as const;
  return (allowed as readonly string[]).includes(v) ? (v as AgencyProjectStatus) : "active";
}

/** Build a typed intent from registry action id + JSON arguments (LLM function path). */
export function marcIntentFromToolAction(
  action: MarcToolDefinition,
  args: Record<string, unknown>,
): MarcIntent | null {
  const primary = action.implementation.intent;

  switch (primary) {
    case "calcom_status":
    case "calcom_slots":
    case "linkedin_status":
    case "linkedin_inbox":
    case "linkedin_sync":
    case "linkedin_queue":
    case "discover":
    case "run_outreach":
    case "send_followups":
    case "pipeline":
    case "agency_journey":
    case "delivery_status":
    case "revenue_status":
    case "outreach_funnel":
    case "integration_status":
    case "instagram_status":
    case "instagram_inbox":
      return { type: primary };
    case "linkedin_draft":
      return {
        type: "linkedin_draft",
        hint: asString(args.hint),
        revision: args.revision != null && args.revision !== "" ? asString(args.revision) : null,
      };
    case "promote_crm": {
      const countRaw = args.count;
      const count =
        typeof countRaw === "number" && Number.isFinite(countRaw)
          ? Math.min(5, Math.max(1, Math.floor(countRaw)))
          : 1;
      return {
        type: "promote_crm",
        hint: args.hint != null ? asString(args.hint) || null : null,
        count,
        draftOutreach: args.draftOutreach === true,
      };
    }
    case "approve": {
      const decision = asString(args.decision, "approve");
      const target = asApprovalTarget(args.target);
      return decision === "deny" ? { type: "deny", target } : { type: "approve", target };
    }
    case "move_stage":
      return {
        type: "move_stage",
        hint: asString(args.hint) || null,
        stage: asPipelineStage(args.stage),
      };
    case "project_status":
      return {
        type: "project_status",
        hint: asString(args.hint) || null,
        status: asProjectStatus(args.status),
      };
    case "complete_milestone":
      return { type: "complete_milestone", hint: asString(args.hint) || null };
    case "agency_search":
      return { type: "agency_search", query: asString(args.query) };
    case "ask_emma":
      return {
        type: "ask_emma",
        prompt: asString(args.prompt),
        scope: args.scope === "act" ? "act" : "report",
      };
    case "emma_status":
      return {
        type: "emma_status",
        action: args.action === "cancel" ? "cancel" : "status",
        requestId: asString(args.request_id) || null,
      };
    case "funnel_report": {
      const days = args.windowDays === 90 ? 90 : 30;
      return { type: "funnel_report", windowDays: days };
    }
    case "ingest_summary": {
      const source = asString(args.source, "all");
      if (source === "huginn" || source === "freehire" || source === "all") {
        return { type: "ingest_summary", source };
      }
      return { type: "ingest_summary", source: "all" };
    }
    case "operator_context": {
      const actionType = asString(args.action, "show");
      if (actionType === "show") {
        return { type: "operator_context", action: "show", patch: {} };
      }
      return {
        type: "operator_context",
        action: "patch",
        patch: {
          focus: args.focus != null ? asString(args.focus) || null : undefined,
          toneNotes: args.toneNotes != null ? asString(args.toneNotes) || null : undefined,
          neverSay: args.neverSay != null ? asString(args.neverSay) || null : undefined,
          notes: args.notes != null ? asString(args.notes) || null : undefined,
        },
      };
    }
    default:
      return null;
  }
}

export function resolveMarcToolCall(
  actionId: string,
  args: Record<string, unknown> = {},
): MarcResolveToolResult {
  const action = marcToolById(actionId);
  if (!action) {
    return {
      ok: false,
      message: `Unknown tool action \`${actionId}\`. See GET /api/admin/marc/tools.`,
    };
  }

  const argCheck = validateMarcToolArguments(action, args);
  if (!argCheck.ok) {
    return {
      ok: false,
      message: `Invalid tool arguments. ${argCheck.issues.map((i) => `${i.field}: ${i.message}`).join("; ")}`,
    };
  }

  const intent = marcIntentFromToolAction(action, args);
  if (!intent) {
    return { ok: false, message: `Tool \`${actionId}\` is not wired to an intent yet.` };
  }

  const fieldCheck = validateMarcIntentFields(intent);
  if (!fieldCheck.ok) {
    return {
      ok: false,
      message: fieldCheck.issues.map((i) => `${i.field}: ${i.message}`).join("; "),
    };
  }

  return { ok: true, intent, action };
}

/** Parse mimicked LLM function calls from operator text or API payloads. */
export function parseMarcLlmToolCall(text: string): MarcLlmToolCall | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const toolLine = /^tool:([a-z0-9_]+)\s*(\{[\s\S]*\})?\s*$/i.exec(trimmed);
  if (toolLine) {
    const name = toolLine[1] ?? "";
    let args: Record<string, unknown> = {};
    if (toolLine[2]) {
      try {
        const parsed = JSON.parse(toolLine[2]) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          args = parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
    return { name, arguments: args };
  }

  if (trimmed.startsWith("{")) {
    try {
      const json = JSON.parse(trimmed) as Record<string, unknown>;
      if (typeof json.name === "string") {
        const rawArgs = json.arguments ?? json.args ?? {};
        return {
          name: json.name,
          arguments:
            rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)
              ? (rawArgs as Record<string, unknown>)
              : typeof rawArgs === "string"
                ? (JSON.parse(rawArgs) as Record<string, unknown>)
                : {},
        };
      }
      const fn = json.function;
      if (fn && typeof fn === "object" && !Array.isArray(fn)) {
        const name = (fn as { name?: string }).name;
        if (name) {
          const rawArgs = (fn as { arguments?: unknown }).arguments;
          let args: Record<string, unknown> = {};
          if (typeof rawArgs === "string") {
            try {
              args = JSON.parse(rawArgs) as Record<string, unknown>;
            } catch {
              args = {};
            }
          } else if (rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)) {
            args = rawArgs as Record<string, unknown>;
          }
          return { name, arguments: args };
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function listMarcLlmFunctionDefinitions(): Array<{
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}> {
  return MARC_TOOL_REGISTRY.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.id,
      description: `${tool.description} Gate: ${tool.gate}.`,
      parameters: marcToolParametersJsonSchema(tool.parameters),
    },
  }));
}

export type MarcTurnRouting = "text" | "intent" | "tool";

export async function resolveMarcTurnIntent(input: {
  text: string;
  pendingQuestion: PendingQuestion;
  intent?: MarcIntent;
}): Promise<
  | {
      routing: MarcTurnRouting;
      intent: MarcIntent;
      toolError?: undefined;
      toolActionId?: string;
      toolArguments?: Record<string, unknown>;
    }
  | {
      routing: "text";
      intent: MarcIntent;
      toolError?: string;
      toolActionId?: undefined;
      toolArguments?: undefined;
    }
> {
  if (input.intent) {
    return { routing: "intent", intent: input.intent };
  }

  const toolCall = parseMarcLlmToolCall(input.text);
  if (toolCall) {
    // Extension tools are catalogued at runtime, not in the static registry.
    if (toolCall.name.startsWith("ext_")) {
      return {
        routing: "tool",
        intent: { type: "chat" },
        toolActionId: toolCall.name,
        toolArguments: toolCall.arguments,
      };
    }
    const resolved = resolveMarcToolCall(toolCall.name, toolCall.arguments);
    if (!resolved.ok) {
      const { classifyMarcIntent } = await import("@/lib/ops/slack-intent");
      return {
        routing: "text",
        intent: classifyMarcIntent(input.text, input.pendingQuestion),
        toolError: resolved.message,
      };
    }
    return {
      routing: "tool",
      intent: resolved.intent,
      toolActionId: toolCall.name,
      toolArguments: toolCall.arguments,
    };
  }

  const { classifyMarcIntent } = await import("@/lib/ops/slack-intent");
  return { routing: "text", intent: classifyMarcIntent(input.text, input.pendingQuestion) };
}