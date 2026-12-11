import { describe, expect, it } from "vitest";
import {
  appIntegrationChip,
  APP_INTEGRATION_SERVICE_ID,
  findIntegrationService,
} from "./integration-app-status";

describe("integration app status", () => {
  const services = [
    {
      id: "huginn" as const,
      label: "Huginn",
      configured: true,
      lastEventAt: "2026-12-01T00:00:00.000Z",
      lastSuccessAt: "2026-12-09T08:00:00.000Z",
      lastDetail: null,
    },
    {
      id: "instagram" as const,
      label: "Instagram",
      configured: false,
      lastEventAt: null,
      lastSuccessAt: null,
      lastDetail: null,
    },
  ];

  it("maps home app marks to integration ids", () => {
    expect(APP_INTEGRATION_SERVICE_ID.linkedin).toBe("harvest");
    expect(APP_INTEGRATION_SERVICE_ID.huginn).toBe("huginn");
  });

  it("formats chips from service rows", () => {
    const huginn = findIntegrationService(services, "huginn");
    expect(appIntegrationChip(huginn)?.text).toMatch(/Last success/);
    const ig = findIntegrationService(services, "instagram");
    expect(appIntegrationChip(ig)).toEqual({ tone: "warn", text: "Not connected" });
  });
});