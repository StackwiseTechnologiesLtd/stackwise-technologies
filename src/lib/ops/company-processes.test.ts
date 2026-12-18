import { describe, expect, it } from "vitest";
import {
  COMPANY_PROCESSES,
  companyGates,
  companyLanes,
  companyProcessesByLane,
} from "@/lib/ops/company-processes";

describe("company processes", () => {
  it("covers every lane and uses a known gate", () => {
    const lanes = new Set(COMPANY_PROCESSES.map((process) => process.lane));
    expect([...lanes].sort()).toEqual([...companyLanes].sort());
    for (const process of COMPANY_PROCESSES) {
      expect(companyGates).toContain(process.gate);
      expect(process.href.startsWith("/admin")).toBe(true);
    }
  });

  it("keeps ids unique", () => {
    const ids = COMPANY_PROCESSES.map((process) => process.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("groups a lane without dropping other lanes", () => {
    const sell = companyProcessesByLane("sell");
    expect(sell.length).toBeGreaterThan(0);
    expect(sell.every((process) => process.lane === "sell")).toBe(true);
    expect(sell.length).toBeLessThan(COMPANY_PROCESSES.length);
  });
});
