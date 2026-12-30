import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadMarcPieceDynamicActions } from "@/lib/ops/marc-pieces/assemble";
import { MARC_COMMUNITY_PIECES } from "@/lib/ops/marc-pieces/community";
import { executeMarcRegistryTool } from "@/lib/ops/marc-tool-runners";
import { invokeMarcTool } from "@/lib/ops/marc-tool-run";
import { resolveMarcTurnIntent } from "@/lib/ops/marc-tool-invoke";

const CATALOG = {
  tools: [
    {
      name: "lookup-lead",
      description: "Look up a lead by email",
      gate: "reads",
      jsonSchema: {
        type: "object",
        required: ["email"],
        properties: {
          email: { type: "string", format: "email", description: "Lead email" },
          limit: { type: "integer", minimum: 1, maximum: 10 },
          verbose: { type: "boolean" },
        },
      },
    },
  ],
};

function mockExtensionHost() {
  const calls: Array<{ url: string; body?: unknown }> = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url: String(url),
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (String(url).endsWith("/marc-tools")) {
        return Response.json(CATALOG);
      }
      return Response.json({ text: "lead found" });
    }),
  );
  return calls;
}

const baseCtx = {
  intent: { type: "chat" } as const,
  text: "tool:ext_lookup_lead",
  pendingQuestion: null,
  approvalVia: "admin" as const,
};

describe("remote-tools extension piece", () => {
  beforeEach(() => {
    vi.stubEnv("MARC_EXTENSION_API_BASE", "https://ext.example.test");
    vi.stubEnv("MARC_EXTENSION_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("catalogues remote tools with schema-derived parameters", async () => {
    mockExtensionHost();
    const dynamic = await loadMarcPieceDynamicActions(MARC_COMMUNITY_PIECES);
    const action = dynamic.find((row) => row.definition.id === "ext_lookup_lead");
    expect(action).toBeDefined();
    expect(action?.definition.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "email", type: "email", required: true }),
        expect.objectContaining({ name: "limit", type: "integer", minInteger: 1, maxInteger: 10 }),
        expect.objectContaining({ name: "verbose", type: "boolean" }),
      ]),
    );
  });

  it("passes arguments through to the remote host under its original name", async () => {
    const calls = mockExtensionHost();
    const reply = await executeMarcRegistryTool({
      ...baseCtx,
      toolActionId: "ext_lookup_lead",
      arguments: { email: "a@b.co", limit: 3 },
    });
    expect(reply?.text).toBe("lead found");
    const run = calls.find((c) => c.url.endsWith("/run-marc-tool"));
    expect(run?.body).toEqual({
      toolName: "lookup-lead",
      props: { email: "a@b.co", limit: 3 },
    });
  });

  it("validates arguments before running", async () => {
    const calls = mockExtensionHost();
    const reply = await executeMarcRegistryTool({
      ...baseCtx,
      toolActionId: "ext_lookup_lead",
      arguments: { limit: 99 },
    });
    expect(reply?.text).toMatch(/Invalid tool arguments/);
    expect(reply?.text).toMatch(/email/);
    expect(calls.some((c) => c.url.endsWith("/run-marc-tool"))).toBe(false);
  });

  it("reports unknown extension tools with the available list", async () => {
    mockExtensionHost();
    const reply = await executeMarcRegistryTool({
      ...baseCtx,
      toolActionId: "ext_nope",
      arguments: {},
    });
    expect(reply?.text).toMatch(/Unknown extension tool/);
    expect(reply?.text).toMatch(/ext_lookup_lead/);
  });

  it("invokes extension tools through the structured invoke path", async () => {
    const calls = mockExtensionHost();
    const reply = await invokeMarcTool({
      actionId: "ext_lookup_lead",
      arguments: { email: "a@b.co" },
    });
    expect(reply.text).toBe("lead found");
    const run = calls.find((c) => c.url.endsWith("/run-marc-tool"));
    expect(run?.body).toEqual({
      toolName: "lookup-lead",
      props: { email: "a@b.co" },
    });
  });

  it("routes tool:ext_* chat text to the extension tool with arguments", async () => {
    const resolved = await resolveMarcTurnIntent({
      text: 'tool:ext_lookup_lead {"email":"a@b.co"}',
      pendingQuestion: null,
    });
    expect(resolved.routing).toBe("tool");
    expect(resolved.toolActionId).toBe("ext_lookup_lead");
    expect(resolved.toolArguments).toEqual({ email: "a@b.co" });
  });
});
