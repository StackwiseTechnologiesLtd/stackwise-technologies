import { describe, expect, it } from "vitest";
import {
  INTEGRATION_CATALOG,
  isIntegrationAppConnected,
  integrationActionHref,
} from "@/lib/admin/integration-catalog";

describe("integration catalog", () => {
  it("sends LinkedIn connect to growth connect page", () => {
    const linkedin = INTEGRATION_CATALOG.find((a) => a.id === "linkedin");
    expect(linkedin).toBeDefined();
    expect(integrationActionHref(linkedin!, false)).toBe("/admin/growth/connect");
    expect(integrationActionHref(linkedin!, true)).toBe("/admin/growth/linkedin");
  });

  it("treats harvest as connected only after events", () => {
    const linkedin = INTEGRATION_CATALOG.find((a) => a.id === "linkedin")!;
    const flags = { slack: false, paystack: false, firecrawl: false };
    expect(
      isIntegrationAppConnected(
        linkedin,
        [{ id: "harvest", configured: true, lastEventAt: null, lastSuccessAt: null }],
        flags,
      ),
    ).toBe(false);
    expect(
      isIntegrationAppConnected(
        linkedin,
        [
          {
            id: "harvest",
            configured: true,
            lastEventAt: "2025-01-01T00:00:00.000Z",
            lastSuccessAt: null,
          },
        ],
        flags,
      ),
    ).toBe(true);
  });
});