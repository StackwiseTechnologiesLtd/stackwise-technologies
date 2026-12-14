import { describe, expect, it } from "vitest";
import {
  marcIntentFromToolAction,
  parseMarcLlmToolCall,
  resolveMarcToolCall,
} from "@/lib/ops/marc-tool-invoke";
import { marcToolById } from "@/lib/ops/marc-tool-registry";

describe("marc-tool-invoke", () => {
  it("parses tool: prefix", () => {
    expect(parseMarcLlmToolCall("tool:calcom_status")).toEqual({
      name: "calcom_status",
      arguments: {},
    });
    expect(parseMarcLlmToolCall('tool:agency_search {"query":"Acme"}')).toEqual({
      name: "agency_search",
      arguments: { query: "Acme" },
    });
  });

  it("parses JSON function payload", () => {
    expect(parseMarcLlmToolCall('{"name":"calcom_slots","arguments":{}}')?.name).toBe(
      "calcom_slots",
    );
  });

  it("resolves agency_search with query", () => {
    const result = resolveMarcToolCall("agency_search", { query: "Acme" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.intent).toEqual({ type: "agency_search", query: "Acme" });
    }
  });

  it("builds approval from decision + target", () => {
    const tool = marcToolById("approval_decide");
    expect(tool).toBeDefined();
    const intent = marcIntentFromToolAction(tool!, {
      decision: "deny",
      target: "outreach_send",
    });
    expect(intent).toEqual({ type: "deny", target: "outreach_send" });
  });
});