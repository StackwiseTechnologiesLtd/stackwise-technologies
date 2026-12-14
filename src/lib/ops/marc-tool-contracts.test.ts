import { describe, expect, it } from "vitest";
import { MARC_TOOL_CONTRACT_REGISTRY } from "@/lib/ops/marc-tool-contract-registry";
import { MARC_TOOLS } from "@/lib/ops/marc-tools";
import {
  marcContractById,
  marcContractForIntent,
  validateMarcIntentFields,
} from "@/lib/ops/marc-tool-contracts";
import { marcIntentPreflight } from "@/lib/ops/marc-tool-preflight";

describe("marc-tool-contracts", () => {
  it("maps each intent to at most one contract", () => {
    const seen = new Map<string, string>();
    for (const contract of MARC_TOOL_CONTRACT_REGISTRY) {
      for (const intent of contract.intents) {
        const prev = seen.get(intent);
        expect(prev, `duplicate intent ${intent}`).toBeUndefined();
        seen.set(intent, contract.id);
      }
    }
  });

  it("links marc-tools contractIds to registry rows", () => {
    for (const tool of MARC_TOOLS) {
      for (const id of tool.contractIds ?? []) {
        expect(marcContractById(id), `missing contract for tool ${tool.id}`).toBeDefined();
      }
    }
  });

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

  it("validates agency search query length", () => {
    const short = validateMarcIntentFields({
      type: "agency_search",
      query: "a",
    });
    expect(short.ok).toBe(false);

    const ok = validateMarcIntentFields({
      type: "agency_search",
      query: "Acme",
    });
    expect(ok.ok).toBe(true);
  });

  it("validates promote count bounds", () => {
    const tooHigh = validateMarcIntentFields({
      type: "promote_crm",
      hint: "top",
      count: 99,
      draftOutreach: false,
    });
    expect(tooHigh.ok).toBe(false);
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

  it("preflight blocks linkedin sync on production by default", async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevFlag = process.env.GROWTH_LINKEDIN_SYNC;
    const prevDb = process.env.DATABASE_URL;
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
    delete process.env.GROWTH_LINKEDIN_SYNC;
    const result = await marcIntentPreflight({ type: "linkedin_sync" });
    process.env.NODE_ENV = prevEnv;
    process.env.GROWTH_LINKEDIN_SYNC = prevFlag;
    if (prevDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDb;
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/production|local/i);
  });
});