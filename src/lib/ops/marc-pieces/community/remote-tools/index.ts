import type { MarcFieldSpec } from "@/lib/ops/marc-tool-definition";
import type { MarcReply } from "@/lib/ops/marc-reply";
import {
  createMarcPiece,
  type MarcPieceAction,
} from "@/lib/ops/marc-pieces/framework";

export const MARC_EXTENSION_API_BASE_ENV = "MARC_EXTENSION_API_BASE";
export const MARC_EXTENSION_API_KEY_ENV = "MARC_EXTENSION_API_KEY";

type RemoteToolRow = {
  name: string;
  description: string;
  jsonSchema?: Record<string, unknown>;
  parameters?: Record<string, unknown>;
  gate?: "reads" | "does" | "asks";
};

function jsonSchemaToFields(schema: Record<string, unknown> | undefined): MarcFieldSpec[] {
  if (!schema || schema.type !== "object") return [];
  const props = schema.properties;
  if (!props || typeof props !== "object") return [];
  const required = new Set(
    Array.isArray(schema.required) ? schema.required.map(String) : [],
  );
  const fields: MarcFieldSpec[] = [];
  for (const [name, raw] of Object.entries(props as Record<string, unknown>)) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const type =
      row.type === "integer"
        ? "integer"
        : row.type === "number"
          ? "number"
          : row.type === "boolean"
            ? "boolean"
            : row.format === "email"
              ? "email"
              : row.format === "date"
                ? "date"
                : "string";
    fields.push({
      name,
      type,
      required: required.has(name),
      description: typeof row.description === "string" ? row.description : undefined,
      enum: Array.isArray(row.enum)
        ? row.enum.filter((v): v is string => typeof v === "string")
        : undefined,
      minLength: typeof row.minLength === "number" ? row.minLength : undefined,
      maxLength: typeof row.maxLength === "number" ? row.maxLength : undefined,
      minInteger: typeof row.minimum === "number" ? row.minimum : undefined,
      maxInteger: typeof row.maximum === "number" ? row.maximum : undefined,
    });
  }
  return fields;
}

function extensionConfig():
  | { base: string; key: string; toolsPath: string; runPath: string }
  | null {
  const base = process.env[MARC_EXTENSION_API_BASE_ENV]?.trim().replace(/\/$/, "");
  const key = process.env[MARC_EXTENSION_API_KEY_ENV]?.trim();
  if (!base || !key) return null;
  return {
    base,
    key,
    toolsPath: process.env.MARC_EXTENSION_TOOLS_PATH?.trim() || "/marc-tools",
    runPath: process.env.MARC_EXTENSION_RUN_PATH?.trim() || "/run-marc-tool",
  };
}

/** Fetch tool catalog from an external Marc extension host (optional). */
export async function fetchMarcRemoteTools(): Promise<RemoteToolRow[]> {
  const config = extensionConfig();
  if (!config) return [];
  const res = await fetch(`${config.base}${config.toolsPath}`, {
    headers: { "x-api-key": config.key },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { tools?: RemoteToolRow[] };
  return Array.isArray(json.tools) ? json.tools : [];
}

export async function runMarcRemoteTool(
  toolName: string,
  props: Record<string, unknown>,
): Promise<MarcReply> {
  const config = extensionConfig();
  if (!config) {
    return {
      text: `Set ${MARC_EXTENSION_API_BASE_ENV} and ${MARC_EXTENSION_API_KEY_ENV} for remote tools.`,
      asked: null,
    };
  }
  try {
    const res = await fetch(`${config.base}${config.runPath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.key,
      },
      body: JSON.stringify({ toolName, props }),
      signal: AbortSignal.timeout(30000),
    });
    const json = (await res.json()) as { text?: string; error?: string };
    if (!res.ok) {
      return { text: json.error ?? `Remote tool ${toolName} failed (${res.status}).`, asked: null };
    }
    if (typeof json.text === "string") {
      return { text: json.text, asked: null };
    }
    return { text: JSON.stringify(json), asked: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "remote tool request failed";
    return { text: `Failed to run ${toolName}: ${message}`, asked: null };
  }
}

async function loadRemoteToolActions(): Promise<readonly MarcPieceAction[]> {
  const tools = await fetchMarcRemoteTools();
  return tools.map((tool) => {
    const id = `ext_${tool.name.replace(/[^a-z0-9_]+/gi, "_").toLowerCase()}`;
    const schema = tool.jsonSchema ?? tool.parameters;
    return {
      definition: {
        id,
        name: tool.name,
        description: tool.description,
        category: "integrations" as const,
        group: "remote_tools",
        gate: tool.gate ?? "reads",
        intents: [],
        implementation: { module: "slack-ops", intent: "chat" },
        parameters: jsonSchemaToFields(schema),
        env: [
          { key: MARC_EXTENSION_API_BASE_ENV, label: "Marc extension API base", required: true },
          { key: MARC_EXTENSION_API_KEY_ENV, label: "Marc extension API key", required: true },
        ],
        examples: [`tool:${id}`],
        rules: ["Remote tool; runs via MARC_EXTENSION_API_BASE (not in-repo)."],
      },
      run: async (ctx) => runMarcRemoteTool(tool.name, ctx.arguments ?? {}),
    };
  });
}

export const initRemoteToolsPiece = () =>
  createMarcPiece({
    id: "remote_tools",
    displayName: "Remote Marc tools",
    description:
      "Optional HTTP extension host: catalog GET + run POST. Off when env is unset.",
    authors: ["stackwise"],
    minimumSupportedRelease: "0.2.0",
    auth: {
      type: "remote",
      displayName: "Extension API",
      apiBaseUrlEnv: MARC_EXTENSION_API_BASE_ENV,
      apiKeyEnv: MARC_EXTENSION_API_KEY_ENV,
      toolsPath: "/marc-tools",
      runPath: "/run-marc-tool",
      apiKeyHeader: "x-api-key",
    },
    actions: [],
    loadActions: loadRemoteToolActions,
    runRemoteAction: runMarcRemoteTool,
  });

export const remoteToolsPiece = initRemoteToolsPiece();