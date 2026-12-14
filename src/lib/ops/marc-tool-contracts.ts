import type { MarcIntent } from "@/lib/ops/slack-intent";
import { marcIntentFieldPayload } from "@/lib/ops/marc-intent-payload";
import type {
  MarcEnvRequirement,
  MarcFieldSpec,
  MarcToolDefinition,
  MarcToolGate,
  MarcToolRuntime,
} from "@/lib/ops/marc-tool-definition";
import { marcToolDefinitionToCatalog } from "@/lib/ops/marc-tool-definition";
import { MARC_TOOL_REGISTRY, marcToolById } from "@/lib/ops/marc-tool-registry";

export type {
  MarcEnvRequirement,
  MarcFieldSpec,
  MarcToolDefinition,
  MarcToolGate,
  MarcToolRuntime,
};

/** @deprecated Use MarcToolDefinition */
export type MarcToolContract = MarcToolDefinition;

export const MARC_TOOL_CONTRACTS: MarcToolDefinition[] = MARC_TOOL_REGISTRY;

const BY_INTENT = new Map<MarcIntent["type"], MarcToolDefinition>();
for (const tool of MARC_TOOL_REGISTRY) {
  for (const intent of tool.intents) {
    BY_INTENT.set(intent, tool);
  }
}

export function marcContractForIntent(intent: MarcIntent): MarcToolDefinition | null {
  return BY_INTENT.get(intent.type) ?? null;
}

export function marcContractById(id: string): MarcToolDefinition | undefined {
  return marcToolById(id);
}

export type MarcFieldValidationIssue = {
  field: string;
  message: string;
};

function validateScalarField(
  spec: MarcFieldSpec,
  value: unknown,
): MarcFieldValidationIssue | null {
  if (value === undefined || value === null || value === "") {
    if (spec.required) {
      return { field: spec.name, message: `${spec.name} is required` };
    }
    return null;
  }

  if (spec.type === "boolean") {
    if (typeof value !== "boolean") {
      return { field: spec.name, message: `${spec.name} must be true or false` };
    }
    return null;
  }

  if (spec.type === "integer" || spec.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { field: spec.name, message: `${spec.name} must be a number` };
    }
    if (spec.type === "integer" && !Number.isInteger(value)) {
      return { field: spec.name, message: `${spec.name} must be an integer` };
    }
    if (spec.minInteger !== undefined && value < spec.minInteger) {
      return {
        field: spec.name,
        message: `${spec.name} must be at least ${spec.minInteger}`,
      };
    }
    if (spec.maxInteger !== undefined && value > spec.maxInteger) {
      return {
        field: spec.name,
        message: `${spec.name} must be at most ${spec.maxInteger}`,
      };
    }
    if (spec.enum) {
      const asString = String(value);
      if (!spec.enum.includes(asString)) {
        return { field: spec.name, message: `${spec.name} must be one of: ${spec.enum.join(", ")}` };
      }
    }
    return null;
  }

  if (typeof value !== "string") {
    return { field: spec.name, message: `${spec.name} must be a string` };
  }
  if (spec.minLength !== undefined && value.length < spec.minLength) {
    return {
      field: spec.name,
      message: `${spec.name} must be at least ${spec.minLength} characters`,
    };
  }
  if (spec.maxLength !== undefined && value.length > spec.maxLength) {
    return {
      field: spec.name,
      message: `${spec.name} must be at most ${spec.maxLength} characters`,
    };
  }
  if (spec.enum && !spec.enum.includes(value)) {
    return { field: spec.name, message: `${spec.name} must be one of: ${spec.enum.join(", ")}` };
  }
  if (spec.pattern && !spec.pattern.test(value)) {
    return { field: spec.name, message: `${spec.name} has an invalid format` };
  }
  if (spec.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { field: spec.name, message: `${spec.name} must be a valid email` };
  }
  if (spec.type === "uuid" && !/^[0-9a-f-]{36}$/i.test(value)) {
    return { field: spec.name, message: `${spec.name} must be a UUID` };
  }
  if (spec.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { field: spec.name, message: `${spec.name} must be YYYY-MM-DD` };
  }
  return null;
}

/** Validate raw JSON arguments for an LLM function / POST invoke (before intent build). */
export function validateMarcToolArguments(
  tool: MarcToolDefinition,
  args: Record<string, unknown>,
): { ok: true } | { ok: false; issues: MarcFieldValidationIssue[] } {
  if (tool.parameters.length === 0) return { ok: true };
  const issues: MarcFieldValidationIssue[] = [];
  for (const spec of tool.parameters) {
    const issue = validateScalarField(spec, args[spec.name]);
    if (issue) issues.push(issue);
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true };
}

/** Validate intent-specific payload against the tool definition (wrong types never reach handlers). */
export function validateMarcIntentFields(
  intent: MarcIntent,
): { ok: true } | { ok: false; issues: MarcFieldValidationIssue[] } {
  const contract = marcContractForIntent(intent);
  if (!contract || contract.parameters.length === 0) return { ok: true };

  const payload = marcIntentFieldPayload(intent);
  const issues: MarcFieldValidationIssue[] = [];
  for (const spec of contract.parameters) {
    const issue = validateScalarField(spec, payload[spec.name]);
    if (issue) issues.push(issue);
  }
  if (intent.type === "funnel_report" && intent.windowDays !== 30 && intent.windowDays !== 90) {
    issues.push({ field: "windowDays", message: "windowDays must be 30 or 90" });
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true };
}

export function formatMarcContractSpec(contract: MarcToolDefinition): string {
  const env =
    contract.env?.map((row) => `${row.key}${row.required ? " (required)" : " (optional)"}`).join(
      ", ",
    ) ?? "none";
  const fields =
    contract.parameters.length === 0
      ? "no parameters"
      : contract.parameters
          .map(
            (f) =>
              `${f.name}: ${f.type}${f.required ? "" : "?"}${
                f.description ? ` — ${f.description}` : ""
              }`,
          )
          .join("; ");
  const rules =
    contract.rules && contract.rules.length > 0
      ? ` Rules: ${contract.rules.join(" ")}`
      : "";
  const runtime =
    contract.runtime === "local_only" ? " Runtime: local/dev only unless env override." : "";
  return `${contract.id} [${contract.gate}]: ${contract.description} Env: ${env}. Fields: ${fields}.${runtime}${rules}`;
}

export function formatMarcContractsForFacts(intentTypes?: MarcIntent["type"][]): string {
  const list =
    intentTypes && intentTypes.length > 0
      ? MARC_TOOL_REGISTRY.filter((c) => c.intents.some((t) => intentTypes.includes(t)))
      : MARC_TOOL_REGISTRY;
  return list.map(formatMarcContractSpec).join(" ");
}

export function formatMarcContractCatalog(): string {
  const lines = ["*Marc tool actions*"];
  for (const tool of MARC_TOOL_REGISTRY) {
    const params =
      tool.parameters.length === 0
        ? "—"
        : tool.parameters.map((f) => `${f.name}${f.required ? "" : "?"}`).join(", ");
    lines.push(`• ${tool.id} (${tool.gate}) — ${params}`);
  }
  return lines.join("\n");
}

/** JSON catalog for admin UI or external builders. */
export function listMarcToolCatalog(): Record<string, unknown>[] {
  return MARC_TOOL_REGISTRY.map((row) => marcToolDefinitionToCatalog(row));
}