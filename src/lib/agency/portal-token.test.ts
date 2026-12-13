import { describe, expect, it } from "vitest";
import {
  deliveryPortalExpired,
  hashDeliveryPortalToken,
  isDeliveryPortalToken,
  newDeliveryPortalToken,
} from "@/lib/agency/portal-token";

describe("delivery portal token", () => {
  it("hashes and validates format", () => {
    const raw = newDeliveryPortalToken();
    expect(isDeliveryPortalToken(raw)).toBe(true);
    expect(isDeliveryPortalToken("short")).toBe(false);
    expect(hashDeliveryPortalToken(raw)).toHaveLength(64);
  });

  it("detects expiry", () => {
    const past = new Date(Date.now() - 1000).toISOString();
    expect(deliveryPortalExpired(past)).toBe(true);
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(deliveryPortalExpired(future)).toBe(false);
  });
});