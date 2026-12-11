import { test, expect } from "@playwright/test";
import { buildAdminSessionCookie, hasE2eDatabase } from "./helpers/admin-session";

const skipBrowser = !process.env.E2E_BROWSER;

function sessionCookie() {
  return {
    name: "sw_admin_session",
    value: buildAdminSessionCookie().split("=")[1] ?? "",
    domain: "127.0.0.1",
    path: "/",
  };
}

test.describe("Admin home UI (browser)", () => {
  test.beforeEach(async ({ context }) => {
    test.skip(skipBrowser, "Set E2E_BROWSER=1 after npm run test:e2e:install");
    await context.addCookies([sessionCookie()]);
  });

  test("home: Marc prompt, greeting, and action chips", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.locator("#marc-prompt")).toBeVisible();
    await expect(page.getByText(/Good (morning|afternoon|evening)/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Find leads/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /What's waiting/i })).toBeVisible();
  });

  test("home: action chip fills composer", async ({ page }) => {
    await page.goto("/admin");
    await page.getByRole("button", { name: /What's waiting/i }).click();
    await expect(page.locator("#marc-prompt")).toHaveValue(/waiting/i);
  });

  test("home: Promote to CRM skill fills composer", async ({ page }) => {
    await page.goto("/admin");
    await page.getByRole("button", { name: "Skills" }).click();
    await page.getByRole("button", { name: "Promote to CRM" }).click();
    await expect(page.locator("#marc-prompt")).toHaveValue(/Promote the top fit to CRM/i);
  });

  test("home: applications section lists integrations", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /Suggested applications/i })).toBeVisible();
    await expect(page.getByText("Slack")).toBeVisible();
    await expect(page.getByText("Paystack")).toBeVisible();
  });

  test("home: company pulse or calm line under greeting", async ({ page }) => {
    test.skip(!hasE2eDatabase(), "DATABASE_URL for pulse SSR");
    await page.goto("/admin");
    const pulseLine = page.locator("header").getByText(
      /waiting on you|Nothing needs a yes|follow-up|triage|Marc has the morning/i,
    );
    await expect(pulseLine).toBeVisible({ timeout: 15_000 });
  });

  test("home: send Marc turn opens drawer and returns reply", async ({ page }) => {
    test.skip(!hasE2eDatabase(), "DATABASE_URL for Marc API");
    await page.goto("/admin");
    await page.locator("#marc-prompt").fill("what can you do");
    await page.getByLabel(/Send/i).click();
    const drawer = page.getByRole("complementary", { name: /Chat with Marc/i });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(/I can use these|Web search|CRM/i).first()).toBeVisible({
      timeout: 45_000,
    });
  });

  test("home: integration status via chat", async ({ page }) => {
    test.skip(!hasE2eDatabase(), "DATABASE_URL for Marc API");
    await page.goto("/admin");
    await page.locator("#marc-prompt").fill("check integrations");
    await page.getByLabel(/Send/i).click();
    const drawer = page.getByRole("complementary", { name: /Chat with Marc/i });
    await expect(drawer.getByText(/Slack|not connected|ready, last success/i).first()).toBeVisible({
      timeout: 45_000,
    });
  });
});

test.describe("Admin routes UI (browser)", () => {
  test("login page without session", async ({ page }) => {
    test.skip(skipBrowser, "Set E2E_BROWSER=1");
    await page.goto("/admin/login");
    await expect(page.getByText(/Sign in with a one-time code/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Send verification code/i })).toBeVisible();
  });

  test("approvals page loads when authed", async ({ page, context }) => {
    test.skip(skipBrowser, "Set E2E_BROWSER=1");
    await context.addCookies([sessionCookie()]);
    await page.goto("/admin/approvals");
    expect(page.url()).toContain("/admin/approvals");
    await expect(page.getByText("Waiting", { exact: true }).first()).toBeVisible({
      timeout: 15_000,
    });
  });
});