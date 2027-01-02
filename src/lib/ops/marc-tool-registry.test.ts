import { describe, expect, it, vi } from "vitest";
import { MARC_TOOLS } from "@/lib/ops/marc-tools";
import {
  marcContractById,
  marcContractForIntent,
  validateMarcIntentFields,
} from "@/lib/ops/marc-tool-contracts";
import { marcIntentPreflight } from "@/lib/ops/marc-tool-preflight";
import {
  MARC_INTEGRATION_GROUPS,
  MARC_TOOL_REGISTRY,
  marcToolById,
} from "@/lib/ops/marc-tool-registry";
import { MARC_TOOL_RUNNERS } from "@/lib/ops/marc-tool-runners";

describe("marc-tool-registry", () => {
  it("maps each intent to at most one tool action", () => {
    const seen = new Map<string, string>();
    for (const tool of MARC_TOOL_REGISTRY) {
      for (const intent of tool.intents) {
        const prev = seen.get(intent);
        expect(prev, `duplicate intent ${intent}`).toBeUndefined();
        seen.set(intent, tool.id);
      }
    }
  });

  it("links integration groups to registry actions", () => {
    for (const group of MARC_INTEGRATION_GROUPS) {
      for (const actionId of group.actionIds) {
        expect(marcToolById(actionId), `missing action ${actionId}`).toBeDefined();
      }
    }
    for (const tool of MARC_TOOLS) {
      for (const actionId of tool.actionIds) {
        expect(marcContractById(actionId)).toBeDefined();
      }
    }
  });

  it("every registry action has a run function", () => {
    for (const tool of MARC_TOOL_REGISTRY) {
      expect(MARC_TOOL_RUNNERS[tool.id], `missing run for ${tool.id}`).toBeTypeOf("function");
    }
  });

  it("every action references a known integration group id", () => {
    const groupIds = new Set(MARC_INTEGRATION_GROUPS.map((g) => g.id));
    for (const tool of MARC_TOOL_REGISTRY) {
      expect(groupIds.has(tool.group)).toBe(true);
    }
  });

  it("validates linkedin revision length", () => {
    const result = validateMarcIntentFields({
      type: "linkedin_draft",
      hint: "",
      revision: "x".repeat(501),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]?.field).toBe("revision");
  });

  it("validates agency search query length", () => {
    expect(validateMarcIntentFields({ type: "agency_search", query: "a" }).ok).toBe(false);
    expect(validateMarcIntentFields({ type: "agency_search", query: "Acme" }).ok).toBe(true);
  });

  it("has calcom slots action", () => {
    expect(marcContractForIntent({ type: "calcom_slots" })?.id).toBe("calcom_slots");
  });

  it("preflight blocks calcom slots without API key", async () => {
    const prev = process.env.CAL_COM_API_KEY;
    delete process.env.CAL_COM_API_KEY;
    const result = await marcIntentPreflight({ type: "calcom_slots" });
    process.env.CAL_COM_API_KEY = prev;
    expect(result.ok).toBe(false);
  });

  it("preflight blocks linkedin sync on production by default", async () => {
    const prevFlag = process.env.GROWTH_LINKEDIN_SYNC;
    const prevDb = process.env.DATABASE_URL;
    vi.stubEnv("NODE_ENV", "production");
    process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
    delete process.env.GROWTH_LINKEDIN_SYNC;
    const result = await marcIntentPreflight({ type: "linkedin_sync" });
    vi.unstubAllEnvs();
    if (prevFlag === undefined) delete process.env.GROWTH_LINKEDIN_SYNC;
    else process.env.GROWTH_LINKEDIN_SYNC = prevFlag;
    if (prevDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDb;
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/production|local/i);
  });
});