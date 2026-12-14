import { beforeEach, describe, expect, it, vi } from "vitest";

const sqlMock = vi.fn();

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => true,
  getSql: () => sqlMock,
  asRows: <T>(rows: T[]) => rows,
}));

vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: async () => {},
}));

describe("hasDuplicateOutreachEmailSent", () => {
  beforeEach(() => {
    sqlMock.mockReset();
  });

  it("returns true when a matching sent row exists", async () => {
    sqlMock.mockResolvedValueOnce([{ id: "prior" }]);
    const { hasDuplicateOutreachEmailSent } = await import("./outreach-dedupe");
    const dup = await hasDuplicateOutreachEmailSent({
      recipientEmail: "Ops@Example.COM",
      subjectLine: "Hi",
      bodyText: "Body",
    });
    expect(dup).toBe(true);
  });

  it("returns false when none found", async () => {
    sqlMock.mockResolvedValueOnce([]);
    const { hasDuplicateOutreachEmailSent } = await import("./outreach-dedupe");
    const dup = await hasDuplicateOutreachEmailSent({
      recipientEmail: "a@b.co",
      subjectLine: "Hi",
      bodyText: "Body",
    });
    expect(dup).toBe(false);
  });
});