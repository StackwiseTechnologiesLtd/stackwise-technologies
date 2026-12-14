import { describe, expect, it } from "vitest";
import {
  marcContractForIntent,
  validateMarcIntentFields,
} from "@/lib/ops/marc-tool-contracts";
import { marcIntentPreflight } from "@/lib/ops/marc-tool-preflight";

describe("marc-tool-contracts", () => {
  it("validates linkedin revision length", () => {
    const intent = {
      type: "linkedin_draft" as const,
      hint: "",
      revision: "x".repeat(501),
    };
    const result = validateMarcIntentFields(intent);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]?.field).toBe("revision");
  });

  it("has calcom slots contract", () => {
    expect(marcContractForIntent({ type: "calcom_slots" })?.id).toBe("calcom_slots");
  });

  it("preflight blocks calcom slots without API key", async () => {
    const prev = process.env.CAL_COM_API_KEY;
    delete process.env.CAL_COM_API_KEY;
    const result = await marcIntentPreflight({ type: "calcom_slots" });
    process.env.CAL_COM_API_KEY = prev;
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/CAL_COM_API_KEY/);
  });
});