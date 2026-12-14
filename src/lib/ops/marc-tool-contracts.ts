import type { MarcIntent } from "@/lib/ops/slack-intent";
import type { MarcToolGate } from "@/lib/ops/marc-tools";
import { marcIntentFieldPayload } from "@/lib/ops/marc-intent-payload";
import { MARC_TOOL_CONTRACT_REGISTRY } from "@/lib/ops/marc-tool-contract-registry";

/** CMND-style field spec for Marc intents (documentation + validation). */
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
  /** When false, tool degrades instead of failing. */
  required?: boolean;
};

export type MarcToolRuntime = "any" | "local_only";

export type MarcToolContract = {
  id: string;
  /** Rows in marc-tools.ts this contract implements. */
  marcToolIds?: readonly string[];
  intents: readonly MarcIntent["type"][];
  gate: MarcToolGate;
  description: string;
  /** Hard rules for operators and LLM facts (production safety). */
  rules?: readonly string[];
  runtime?: MarcToolRuntime;
  env?: readonly MarcEnvRequirement[];
  requiresDatabase?: boolean;
  fields: readonly MarcFieldSpec[];
};

export const MARC_TOOL_CONTRACTS: MarcToolContract[] = MARC_TOOL_CONTRACT_REGISTRY;

const BY_INTENT = new Map<MarcIntent["type"], MarcToolContract>();
for (const contract of MARC_TOOL_CONTRACTS) {
  for (const intent of contract.intents) {
    BY_INTENT.set(intent, contract);
  }
}

export function marcContractForIntent(intent: MarcIntent): MarcToolContract | null {
  return BY_INTENT.get(intent.type) ?? null;
}

export function marcContractById(id: string): MarcToolContract | undefined {
  return MARC_TOOL_CONTRACTS.find((row) => row.id === id);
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

/** Validate intent-specific payload against the contract (wrong types never reach handlers). */
export function validateMarcIntentFields(
  intent: MarcIntent,
): { ok: true } | { ok: false; issues: MarcFieldValidationIssue[] } {
  const contract = marcContractForIntent(intent);
  if (!contract || contract.fields.length === 0) return { ok: true };

  const payload = marcIntentFieldPayload(intent);
  const issues: MarcFieldValidationIssue[] = [];
  for (const spec of contract.fields) {
    const issue = validateScalarField(spec, payload[spec.name]);
    if (issue) issues.push(issue);
  }
  if (intent.type === "funnel_report" && intent.windowDays !== 30 && intent.windowDays !== 90) {
    issues.push({ field: "windowDays", message: "windowDays must be 30 or 90" });
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true };
}

export function formatMarcContractSpec(contract: MarcToolContract): string {
  const env =
    contract.env?.map((row) => `${row.key}${row.required ? " (required)" : " (optional)"}`).join(
      ", ",
    ) ?? "none";
  const fields =
    contract.fields.length === 0
      ? "no parameters"
      : contract.fields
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
      ? MARC_TOOL_CONTRACTS.filter((c) => c.intents.some((t) => intentTypes.includes(t)))
      : MARC_TOOL_CONTRACTS;
  return list.map(formatMarcContractSpec).join(" ");
}

/** Compact operator reference (admin docs / list_tools supplement). */
export function formatMarcContractCatalog(): string {
  const lines = ["*Marc tool contracts*"];
  for (const contract of MARC_TOOL_CONTRACTS) {
    const params =
      contract.fields.length === 0
        ? "—"
        : contract.fields.map((f) => `${f.name}${f.required ? "" : "?"}`).join(", ");
    lines.push(`• ${contract.id} (${contract.gate}) — ${params}`);
  }
  return lines.join("\n");
}