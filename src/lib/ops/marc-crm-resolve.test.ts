import { describe, expect, it } from "vitest";
import {
  parseCompleteMilestoneHint,
  parseMoveStageRequest,
  parseProjectStatusRequest,
  parseStageToken,
} from "@/lib/ops/marc-crm-resolve";

describe("parseStageToken", () => {
  it("maps aliases to pipeline stages", () => {
    expect(parseStageToken("engaged")).toBe("replied");
    expect(parseStageToken("meeting booked")).toBe("booked");
    expect(parseStageToken("won")).toBe("won");
    expect(parseStageToken("outreach")).toBe("outreach");
  });
});

describe("parseMoveStageRequest", () => {
  it("parses move and mark phrasing", () => {
    expect(parseMoveStageRequest("move Acme Corp to outreach")).toEqual({
      hint: "Acme Corp",
      stage: "outreach",
    });
    expect(parseMoveStageRequest("mark John Smith as won")).toEqual({
      hint: "John Smith",
      stage: "won",
    });
    expect(parseMoveStageRequest("set Acme deal stage to booked")).toEqual({
      hint: "Acme",
      stage: "booked",
    });
  });
});

describe("project and milestone parsers", () => {
  it("parses project status updates", () => {
    expect(parseProjectStatusRequest("set Acme project to delivered")).toEqual({
      hint: "Acme",
      status: "delivered",
    });
  });

  it("parses milestone completion", () => {
    expect(parseCompleteMilestoneHint("complete next milestone for Acme")).toBe("Acme");
  });
});