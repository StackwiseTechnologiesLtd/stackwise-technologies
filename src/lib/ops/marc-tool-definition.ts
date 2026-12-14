import type { MarcIntent } from "@/lib/ops/slack-intent";

/** How far Marc may go without an admin (Stackwise gates ≈ CMND `dangerous`). */
export type MarcToolGate = "does" | "asks" | "reads";

export type MarcToolCategory = "core" | "integrations" | "growth" | "agency" | "ops";

export type MarcToolRuntime = "any" | "local_only";

/** CMND `argumentSchema` field (JSON-schema-like, validated in-repo). */
export type MarcFieldSpec = {
  name: string;
  type: "string" | "number" | "integer" | "boolean" | "email" | "uuid" | "date";
  required?: boolean;
  description?: string;
  enum?: readonly string[];
  minLength?: number;
  maxLength?: number;
  minInteger?: number;
  maxInteger?: number;
  pattern?: RegExp;
};

export type MarcEnvRequirement = {
  key: string;
  label: string;
  /** When false, tool degrades instead of failing preflight. */
  required?: boolean;
};

/**
 * One callable Marc action — metadata in `marc-tool-registry.ts`, `run` in `marc-tool-runners.ts`.
 * Wire the same `intents` in `slack-intent.ts`. Use `defineMarcTool()` to co-locate when adding new modules.
 */
export type MarcToolDefinition = {
  /** Stable id (snake_case). Used in tests, docs, and future structured tool calls. */
  id: string;
  /** Short label for catalogs. */
  name: string;
  /** Technical description (facts + preflight errors). */
  description: string;
  category: MarcToolCategory;
  /** Integration bundle id — groups operator UI in `MARC_INTEGRATION_GROUPS`. */
  group: string;
  gate: MarcToolGate;
  /** Natural-language routing: classifyMarcIntent must produce one of these. */
  intents: readonly MarcIntent["type"][];
  /**
   * Where the handler lives (documentation + consistency tests).
   * `handleMarcTurn` in slack-ops.ts should branch on `intents`.
   */
  implementation: {
    module: "slack-ops";
    /** Primary intent type for the switch branch. */
    intent: MarcIntent["type"];
  };
  /** Example operator phrases (manual test + MARC_AI_COMPANY_SETUP). */
  examples?: readonly string[];
  /** Operator-facing one-liner; falls back to description in group UI. */
  operatorSummary?: string;
  /** Production safety — copied into LLM facts. */
  rules?: readonly string[];
  runtime?: MarcToolRuntime;
  env?: readonly MarcEnvRequirement[];
  requiresDatabase?: boolean;
  parameters: readonly MarcFieldSpec[];
  /** CMND `isLongRunningTool` — runs in Marc `later` callback. */
  longRunning?: boolean;
};

/** Operator-facing integration bundle (derived from registry `group` ids). */
export type MarcIntegrationGroup = {
  id: string;
  name: string;
  does: string;
  gate: MarcToolGate;
  /** `MarcToolDefinition.id` list */
  actionIds: readonly string[];
};

export function marcToolIsDangerous(def: MarcToolDefinition): boolean {
  return def.gate === "asks";
}

/** JSON Schema-ish object for admin UI / future function-calling (no RegExp). */
export function marcToolParametersJsonSchema(
  parameters: readonly MarcFieldSpec[],
): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const field of parameters) {
    const prop: Record<string, unknown> = { type: field.type === "integer" ? "integer" : field.type };
    if (field.description) prop.description = field.description;
    if (field.enum) prop.enum = [...field.enum];
    if (field.minLength !== undefined) prop.minLength = field.minLength;
    if (field.maxLength !== undefined) prop.maxLength = field.maxLength;
    if (field.minInteger !== undefined) prop.minimum = field.minInteger;
    if (field.maxInteger !== undefined) prop.maximum = field.maxInteger;
    properties[field.name] = prop;
    if (field.required) required.push(field.name);
  }
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
    additionalProperties: false,
  };
}

export function marcToolDefinitionToCatalog(def: MarcToolDefinition): Record<string, unknown> {
  return {
    id: def.id,
    name: def.name,
    description: def.description,
    category: def.category,
    group: def.group,
    gate: def.gate,
    dangerous: marcToolIsDangerous(def),
    intents: [...def.intents],
    implementation: def.implementation,
    parameters: marcToolParametersJsonSchema(def.parameters),
    env: def.env?.map((row) => ({
      key: row.key,
      label: row.label,
      required: row.required ?? false,
    })),
    requiresDatabase: def.requiresDatabase ?? false,
    runtime: def.runtime ?? "any",
    rules: def.rules ?? [],
    examples: def.examples ?? [],
    longRunning: def.longRunning ?? false,
  };
}