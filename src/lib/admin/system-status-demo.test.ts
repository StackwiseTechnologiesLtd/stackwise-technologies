import { describe, expect, it } from "vitest";
import { systemStatusDemoServices } from "./system-status-demo";

describe("systemStatusDemoServices", () => {
  it("returns three series with 60-day histories", () => {
    const services = systemStatusDemoServices();
    expect(services).toHaveLength(3);
    for (const s of services) {
      expect(s.history).toHaveLength(60);
    }
  });
});