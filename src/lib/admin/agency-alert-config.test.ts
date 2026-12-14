import { afterEach, describe, expect, it } from "vitest";
import { agencyAlertThresholds } from "@/lib/admin/agency-alert-config";

describe("agencyAlertThresholds", () => {
  const prev = process.env.AGENCY_ALERT_THRESHOLDS;

  afterEach(() => {
    if (prev === undefined) delete process.env.AGENCY_ALERT_THRESHOLDS;
    else process.env.AGENCY_ALERT_THRESHOLDS = prev;
  });

  it("defaults when env unset", () => {
    delete process.env.AGENCY_ALERT_THRESHOLDS;
    expect(agencyAlertThresholds()).toEqual({
      triageLeadsMin: 1,
      instagramFailedMin: 1,
    });
  });

  it("parses JSON overrides", () => {
    process.env.AGENCY_ALERT_THRESHOLDS = JSON.stringify({
      triageLeadsMin: 12,
      instagramFailedMin: 3,
    });
    expect(agencyAlertThresholds().triageLeadsMin).toBe(12);
    expect(agencyAlertThresholds().instagramFailedMin).toBe(3);
  });
});