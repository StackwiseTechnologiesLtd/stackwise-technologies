import { test, expect } from "@playwright/test";
import { buildAdminSessionCookie } from "./helpers/admin-session";

/**
 * Client-rendered Marc UI — requires Playwright browsers (`npm run test:e2e:install`).
 */
test.describe("Admin home UI (browser)", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      {
        name: "sw_admin_session",
        value: buildAdminSessionCookie().split("=")[1] ?? "",
        domain: "127.0.0.1",
        path: "/",
      },
    ]);
  });

  test("Marc prompt and action chips", async ({ page }) => {
    test.skip(
      !process.env.E2E_BROWSER,
      "Set E2E_BROWSER=1 after npm run test:e2e:install",
    );
    await page.goto("/admin");
    await expect(page.locator("#marc-prompt")).toBeVisible();
    await expect(page.getByRole("button", { name: /Find leads/i })).toBeVisible();
  });
});