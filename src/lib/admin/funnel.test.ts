import { describe, expect, it } from "vitest";
import { funnelReportToCsv, parseFunnelWindowParam } from "@/lib/admin/funnel";
import type { AgencyFunnelReport } from "@/lib/admin/funnel";

describe("funnel", () => {
  it("parses window param", () => {
    expect(parseFunnelWindowParam("90")).toBe(90);
    expect(parseFunnelWindowParam("7")).toBe(30);
  });

  it("exports csv", () => {
    const report: AgencyFunnelReport = {
      windowDays: 30,
      activeTotal: 2,
      wonInWindow: 1,
      stages: [
        {
          stage: "new",
          label: "New",
          activeCount: 2,
          createdInWindow: 1,
        },
      ],
      sources: [{ source: "harvest", count: 2 }],
    };
    const csv = funnelReportToCsv(report);
    expect(csv).toContain("active_total,2");
    expect(csv).toContain("harvest,2");
  });
});