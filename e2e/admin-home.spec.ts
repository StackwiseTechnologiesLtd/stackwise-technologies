import { test, expect } from "@playwright/test";
import { buildAdminSessionCookie, hasE2eDatabase } from "./helpers/admin-session";

const authHeaders = () => ({ Cookie: buildAdminSessionCookie() });

test.describe("Admin home autonomy UI", () => {
  test("admin home loads authenticated shell", async ({ request }) => {
    const res = await request.get("/admin", { headers: authHeaders() });
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain("Admin | Stackwise");
  });

  test("connections section lists Slack app", async ({ request }) => {
    test.skip(!hasE2eDatabase(), "Set DATABASE_URL for integration e2e");
    const res = await request.get("/admin", { headers: authHeaders() });
    const html = await res.text();
    expect(html).toContain("Slack");
  });

  test("company pulse copy when DB configured", async ({ request }) => {
    test.skip(!hasE2eDatabase(), "Set DATABASE_URL for integration e2e");
    const pulseRes = await request.get("/api/admin/ops/pulse", {
      headers: authHeaders(),
    });
    expect(pulseRes.status()).toBe(200);
    const pulse = (await pulseRes.json()) as { headline?: string };
    const pageRes = await request.get("/admin", { headers: authHeaders() });
    const html = await pageRes.text();
    if (pulse.headline && !pulse.headline.includes("Nothing needs a yes")) {
      expect(html.length).toBeGreaterThan(1000);
    }
  });
});