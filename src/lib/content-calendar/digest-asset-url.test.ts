import { afterEach, describe, expect, it } from "vitest";
import {
  createDigestAssetToken,
  digestAssetPublicUrl,
  verifyDigestAssetToken,
} from "./digest-asset-url";

const SECRET = "a".repeat(32);

describe("digest-asset-url", () => {
  afterEach(() => {
    delete process.env.AGENCY_ALERT_CRON_SECRET;
  });

  it("signs and verifies asset tokens", () => {
    process.env.AGENCY_ALERT_CRON_SECRET = SECRET;
    const token = createDigestAssetToken("asset-uuid", 3600);
    expect(token).not.toBeNull();
    expect(verifyDigestAssetToken("asset-uuid", token!.exp, token!.sig)).toBe(true);
    expect(verifyDigestAssetToken("asset-uuid", token!.exp, "bad")).toBe(false);
  });

  it("builds public URLs when secret is configured", () => {
    process.env.AGENCY_ALERT_CRON_SECRET = SECRET;
    const url = digestAssetPublicUrl("https://example.com", "abc");
    expect(url).toMatch(/^https:\/\/example\.com\/api\/content-calendar\/digest-asset\?/);
  });
});