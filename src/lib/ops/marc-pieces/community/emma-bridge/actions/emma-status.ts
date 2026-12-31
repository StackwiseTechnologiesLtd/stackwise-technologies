import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";
import {
  cancelEmmaRequest,
  listEmmaRequests,
  type EmmaBridgeRequest,
} from "@/lib/ops/emma-bridge/repository";

function ageLabel(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function statusLine(request: EmmaBridgeRequest): string {
  const prompt =
    request.prompt.length > 80
      ? `${request.prompt.slice(0, 77)}...`
      : request.prompt;
  const detail =
    request.status === "queued"
      ? `queued ${ageLabel(request.createdAt)}, Emma hasn't picked it up yet`
      : request.status === "claimed"
        ? `Emma is on it (claimed, asked ${ageLabel(request.createdAt)})`
        : `${request.status} (asked ${ageLabel(request.createdAt)})`;
  return `• ${detail}: ${prompt}`;
}

export const emmaStatusAction = createMarcPieceAction({
  definition: {
    id: "emma_status",
    name: "Emma status",
    description:
      "List recent Emma bridge requests with status, or cancel a still-queued one.",
    category: "ops",
    group: "emma_bridge",
    gate: "reads",
    intents: ["emma_status"],
    implementation: { module: "slack-ops", intent: "emma_status" },
    examples: ["Emma status", "has Emma replied yet?", "cancel that Emma request"],
    rules: [
      "Answer from the queue table only; never guess whether Emma has replied.",
      "Only queued requests can be cancelled; claimed means she is already on it.",
    ],
    parameters: [
      {
        name: "action",
        type: "string",
        required: false,
        enum: ["status", "cancel"],
        description: "status (default) lists requests; cancel cancels a queued one.",
      },
      {
        name: "request_id",
        type: "uuid",
        required: false,
        description: "Specific request to cancel; defaults to the latest active one.",
      },
    ],
    requiresDatabase: true,
  },
  run: async (ctx) => {
    if (ctx.approvalVia !== "admin" || !ctx.adminEmail) {
      return {
        text: "Emma requests live in the admin chat. Check there for her status and replies.",
        asked: null,
      };
    }
    const intent = ctx.intent.type === "emma_status" ? ctx.intent : null;
    const action =
      intent?.action ??
      (ctx.arguments?.action === "cancel" ? "cancel" : "status");
    const requestId =
      intent?.requestId ??
      (typeof ctx.arguments?.request_id === "string"
        ? ctx.arguments.request_id
        : null);
    try {
      if (action === "cancel") {
        const result = await cancelEmmaRequest({
          requestedBy: ctx.adminEmail,
          requestId,
        });
        if (!result.ok) {
          return {
            text:
              result.reason === "not_found"
                ? "No Emma request to cancel."
                : result.status === "claimed"
                  ? "Emma is already on that one, so I can't cancel it here. Tell Emma directly to stop."
                  : `That request is already ${result.status ?? "finished"}, nothing to cancel.`,
            asked: null,
          };
        }
        return { text: "Cancelled that Emma request.", asked: null };
      }
      const requests = await listEmmaRequests({ requestedBy: ctx.adminEmail });
      if (requests.length === 0) {
        return {
          text: "No Emma requests yet. Say 'ask Emma to...' and I'll queue one.",
          asked: null,
        };
      }
      return {
        text: `Emma requests:\n${requests.map(statusLine).join("\n")}`,
        asked: null,
      };
    } catch {
      return {
        text: "Couldn't check Emma's queue — database unavailable.",
        asked: null,
      };
    }
  },
});
