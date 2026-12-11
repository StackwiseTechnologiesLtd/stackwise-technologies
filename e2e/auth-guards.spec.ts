import { test, expect } from "@playwright/test";
import { buildAdminSessionCookie } from "./helpers/admin-session";

test.describe("Admin auth guards", () => {
  test("login page is public", async ({ request }) => {
    const res = await request.get("/admin/login");
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/Sign in with a one-time code/i);
  });

  test("ops pulse requires session", async ({ request }) => {
    const res = await request.get("/api/admin/ops/pulse");
    expect(res.status()).toBe(401);
  });

  test("marc API requires session", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      data: { text: "check integrations" },
    });
    expect(res.status()).toBe(401);
  });

  test("admin home HTML loads with session cookie", async ({ request }) => {
    const res = await request.get("/admin", {
      headers: { Cookie: buildAdminSessionCookie() },
    });
    expect(res.status()).toBeLessThan(400);
    const html = await res.text();
    expect(html).toMatch(/Marc/i);
  });
});