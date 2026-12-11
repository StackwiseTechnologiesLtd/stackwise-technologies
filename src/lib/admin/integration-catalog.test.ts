import { describe, expect, it } from "vitest";
import {
  INTEGRATION_CATALOG,
  integrationMatchesBrowseTab,
  isIntegrationAppConnected,
  integrationActionHref,
} from "@/lib/admin/integration-catalog";

describe("integration catalog", () => {
  it("browse tabs split recommended vs more in category", () => {
    const linkedin = INTEGRATION_CATALOG.find((a) => a.id === "linkedin")!;
    const x = INTEGRATION_CATALOG.find((a) => a.id === "x")!;
    expect(integrationMatchesBrowseTab(linkedin, "Recommended")).toBe(true);
    expect(integrationMatchesBrowseTab(linkedin, "Pipeline")).toBe(false);
    expect(integrationMatchesBrowseTab(x, "Communication")).toBe(true);
    expect(integrationMatchesBrowseTab(x, "Recommended")).toBe(false);
  });

  it("sends LinkedIn connect to growth connect page with platform query", () => {
    const linkedin = INTEGRATION_CATALOG.find((a) => a.id === "linkedin");
    expect(linkedin).toBeDefined();
    expect(integrationActionHref(linkedin!, false)).toBe(
      "/admin/growth/connect?platform=linkedin",
    );
    expect(integrationActionHref(linkedin!, true)).toBe("/admin/growth/linkedin");
  });

  it("treats LinkedIn as connected when platform session is active", () => {
    const linkedin = INTEGRATION_CATALOG.find((a) => a.id === "linkedin")!;
    const flags = { slack: false, paystack: false, firecrawl: false };
    expect(
      isIntegrationAppConnected(linkedin, [], flags, [
        {
          platform: "linkedin",
          connected: true,
          sessionStatus: "active",
          updatedAt: null,
          lastSyncAt: null,
          displayLabel: null,
          lastHealthCheckAt: null,
          lastError: null,
          connectedAccountLabel: null,
        },
      ]),
    ).toBe(true);
  });
});