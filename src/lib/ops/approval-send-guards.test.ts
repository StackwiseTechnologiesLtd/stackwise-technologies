import { describe, expect, it } from "vitest";
import { assertApprovalExecuteAllowed } from "@/lib/ops/approval-send-guards";
import type { OperatorApproval } from "@/lib/ops/approvals";

function approval(overrides: Partial<OperatorApproval>): OperatorApproval {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    kind: "outreach_send",
    resourceKey: "run-1",
    title: "t",
    summary: "s",
    payload: {},
    status: "running",
    channels: "",
    decidedVia: null,
    resultNote: null,
    errorMessage: null,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    decidedAt: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("assertApprovalExecuteAllowed", () => {
  it("allows running", () => {
    expect(() => assertApprovalExecuteAllowed(approval({ status: "running" }))).not.toThrow();
  });

  it("rejects approved", () => {
    expect(() => assertApprovalExecuteAllowed(approval({ status: "approved" }))).toThrow(
      /not runnable/i,
    );
  });
});