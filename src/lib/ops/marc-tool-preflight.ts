import { parseCalComPublicEvent } from "@/lib/booking";
import { isDatabaseConfigured } from "@/lib/db/postgres";
import { isCalComApiConfigured } from "@/lib/integrations/cal-com";
import { getCalComKeyExpiryState } from "@/lib/integrations/cal-com-key-expiry";
import {
  formatMarcContractSpec,
  marcContractForIntent,
  validateMarcIntentFields,
  type MarcToolContract,
} from "@/lib/ops/marc-tool-contracts";
import type { MarcIntent } from "@/lib/ops/slack-intent";

export type MarcPreflightResult =
  | { ok: true; contract: MarcToolContract | null }
  | { ok: false; message: string };

function envPresent(key: string): boolean {
  return Boolean(process.env[key]?.trim());
}

function checkEnv(contract: MarcToolContract): string | null {
  if (!contract.env) return null;
  const missing = contract.env.filter((row) => row.required && !envPresent(row.key));
  if (missing.length === 0) return null;
  return `Missing: ${missing.map((m) => m.label).join(", ")} (set ${missing.map((m) => m.key).join(", ")})`;
}

async function checkCalComSlots(): Promise<string | null> {
  if (!isCalComApiConfigured()) {
    return "Cal.com slots need CAL_COM_API_KEY on this Worker. Marc can still share the public booking link.";
  }
  const expiry = getCalComKeyExpiryState();
  if (expiry.level === "expired") {
    return expiry.message ?? "Cal.com API key expired — rotate before using slots.";
  }
  try {
    parseCalComPublicEvent();
  } catch {
    return "NEXT_PUBLIC_CAL_COM_BOOKING_URL must be a valid cal.com event URL.";
  }
  return null;
}

/** Prerequisites + field types before any external Marc tool runs (CMND argumentSchema gate). */
export async function marcIntentPreflight(intent: MarcIntent): Promise<MarcPreflightResult> {
  const fieldCheck = validateMarcIntentFields(intent);
  if (!fieldCheck.ok) {
    const contract = marcContractForIntent(intent);
    const spec = contract ? formatMarcContractSpec(contract) : intent.type;
    const detail = fieldCheck.issues.map((i) => `${i.field}: ${i.message}`).join("; ");
    return {
      ok: false,
      message: `I won't run that — invalid input. ${detail}\n\nExpected: ${spec}`,
    };
  }

  const contract = marcContractForIntent(intent);
  if (!contract) return { ok: true, contract: null };

  if (contract.requiresDatabase && !isDatabaseConfigured()) {
    return { ok: false, message: "DATABASE_URL is required for this action." };
  }

  const envError = checkEnv(contract);
  if (envError) {
    return {
      ok: false,
      message: `${envError}\n\nTool: ${formatMarcContractSpec(contract)}`,
    };
  }

  if (intent.type === "calcom_slots") {
    const calError = await checkCalComSlots();
    if (calError) {
      return { ok: false, message: `${calError}\n\n${formatMarcContractSpec(contract)}` };
    }
  }

  if (intent.type === "linkedin_sync" && process.env.NODE_ENV === "production") {
    if (process.env.GROWTH_LINKEDIN_SYNC !== "1") {
      return {
        ok: false,
        message:
          "LinkedIn inbox sync runs on your Mac (npm run growth:linkedin-inbox), not on production.",
      };
    }
  }

  return { ok: true, contract };
}

export function shouldRunMarcPreflight(intent: MarcIntent): boolean {
  return marcContractForIntent(intent) !== null;
}