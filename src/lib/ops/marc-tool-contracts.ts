import type { MarcIntent } from "@/lib/ops/slack-intent";
import type { MarcToolGate } from "@/lib/ops/marc-tools";

/** CMND-style field spec for Marc intents (documentation + validation). */
export type MarcFieldSpec = {
  name: string;
  type: "string" | "number" | "integer" | "boolean" | "email" | "uuid" | "date";
  required?: boolean;
  description?: string;
  enum?: readonly string[];
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
};

export type MarcEnvRequirement = {
  key: string;
  label: string;
  /** When false, tool degrades instead of failing. */
  required?: boolean;
};

export type MarcToolContract = {
  id: string;
  intents: readonly MarcIntent["type"][];
  gate: MarcToolGate;
  description: string;
  env?: readonly MarcEnvRequirement[];
  requiresDatabase?: boolean;
  fields: readonly MarcFieldSpec[];
};

export const MARC_TOOL_CONTRACTS: MarcToolContract[] = [
  {
    id: "calcom_status",
    intents: ["calcom_status"],
    gate: "reads",
    description: "Cal.com connection and event types (link-only without API key).",
    env: [
      { key: "NEXT_PUBLIC_CAL_COM_BOOKING_URL", label: "Public booking URL", required: false },
      { key: "CAL_COM_API_KEY", label: "Cal.com API key", required: false },
      { key: "CAL_COM_API_KEY_EXPIRES_AT", label: "Key expiry YYYY-MM-DD", required: false },
    ],
    fields: [],
  },
  {
    id: "calcom_slots",
    intents: ["calcom_slots"],
    gate: "reads",
    description: "List next bookable slots from Cal.com (Google calendar sync).",
    env: [
      { key: "CAL_COM_API_KEY", label: "Cal.com API key", required: true },
      { key: "NEXT_PUBLIC_CAL_COM_BOOKING_URL", label: "Public booking URL", required: true },
      { key: "CAL_COM_API_KEY_EXPIRES_AT", label: "Key expiry YYYY-MM-DD", required: false },
      { key: "TIMEZONE", label: "Display timezone", required: false },
    ],
    requiresDatabase: false,
    fields: [
      {
        name: "daysAhead",
        type: "integer",
        required: false,
        description: "Implicit 7; API allows 3–14",
      },
    ],
  },
  {
    id: "linkedin_inbox_sync",
    intents: ["linkedin_sync"],
    gate: "reads",
    description: "Playwright pull of LinkedIn DMs (dev machine, not production Worker).",
    env: [{ key: "DATABASE_URL", label: "Neon", required: true }],
    requiresDatabase: true,
    fields: [],
  },
  {
    id: "linkedin_draft",
    intents: ["linkedin_draft"],
    gate: "asks",
    description: "Draft a LinkedIn DM from synced inbox rows.",
    requiresDatabase: true,
    env: [{ key: "OPENROUTER_API_KEY", label: "OpenRouter (AI draft)", required: false }],
    fields: [
      {
        name: "hint",
        type: "string",
        required: false,
        maxLength: 120,
        description: "Sender name or thread hint; empty uses latest thread on revision.",
      },
      {
        name: "revision",
        type: "string",
        required: false,
        maxLength: 500,
        description: "Operator edit instruction when pending linkedin_reply.",
      },
    ],
  },
  {
    id: "run_outreach",
    intents: ["run_outreach"],
    gate: "asks",
    description: "Draft outreach batch onto Approvals.",
    requiresDatabase: true,
    fields: [
      {
        name: "limit",
        type: "integer",
        required: false,
        description: "Implicit 8; max 500 in engine.",
      },
    ],
  },
];

const BY_INTENT = new Map<MarcIntent["type"], MarcToolContract>();
for (const contract of MARC_TOOL_CONTRACTS) {
  for (const intent of contract.intents) {
    BY_INTENT.set(intent, contract);
  }
}

export function marcContractForIntent(intent: MarcIntent): MarcToolContract | null {
  return BY_INTENT.get(intent.type) ?? null;
}

export type MarcFieldValidationIssue = {
  field: string;
  message: string;
};

function validateStringField(
  spec: MarcFieldSpec,
  value: unknown,
): MarcFieldValidationIssue | null {
  if (value === undefined || value === null || value === "") {
    if (spec.required) {
      return { field: spec.name, message: `${spec.name} is required` };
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

  const payload: Record<string, unknown> = {};
  if (intent.type === "linkedin_draft") {
    payload.hint = intent.hint;
    payload.revision = intent.revision;
  }

  const issues: MarcFieldValidationIssue[] = [];
  for (const spec of contract.fields) {
    const issue = validateStringField(spec, payload[spec.name]);
    if (issue) issues.push(issue);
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
  return `${contract.id} [${contract.gate}]: ${contract.description} Env: ${env}. Fields: ${fields}.`;
}

export function formatMarcContractsForFacts(intentTypes?: MarcIntent["type"][]): string {
  const list =
    intentTypes && intentTypes.length > 0
      ? MARC_TOOL_CONTRACTS.filter((c) => c.intents.some((t) => intentTypes.includes(t)))
      : MARC_TOOL_CONTRACTS;
  return list.map(formatMarcContractSpec).join(" ");
}