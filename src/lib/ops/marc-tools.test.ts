import { describe, expect, it } from "vitest";
import { formatIntegrationReport, formatMarcTools, type MarcTool } from "./marc-tools";

const tools: MarcTool[] = [
  { id: "web_search", name: "Web search", does: "Find people.", gate: "does", actionIds: [] },
  { id: "email", name: "Email", does: "Draft a note.", gate: "asks", actionIds: [] },
  { id: "instagram", name: "Instagram", does: "See if DMs are connected.", gate: "reads", actionIds: [] },
];

describe("Marc tools", () => {
  it("groups what he can do, what waits, and what he only reads", () => {
    const text = formatMarcTools(tools);
    expect(text.indexOf("I do these")).toBeLessThan(text.indexOf("I draft these"));
    expect(text.indexOf("I draft these")).toBeLessThan(text.indexOf("I don't act in them yet"));
    expect(text).toContain("Web search — Find people.");
    expect(text).toContain("Email — Draft a note.");
    expect(text).toContain("Instagram — See if DMs are connected.");
  });

  it("reports connection when last success is a Date", () => {
    const text = formatIntegrationReport([
      {
        label: "Huginn",
        configured: true,
        lastSuccessAt: new Date("2026-12-09T08:15:00.000Z") as unknown as string,
      },
    ]);
    expect(text).toContain("Huginn");
    expect(text).toContain("2026-12-09 08:15");
  });

  it("reports connection and last success without extra detail", () => {
    const text = formatIntegrationReport([
      { label: "Huginn webhooks", configured: true, lastSuccessAt: "2026-12-09T08:15:00.000Z" },
      { label: "Instagram DM", configured: false, lastSuccessAt: null },
    ]);
    expect(text).toContain("Huginn webhooks — ready, last success 2026-12-09 08:15");
    expect(text).toContain("Instagram DM — not connected, last success nothing in yet");
  });
});
