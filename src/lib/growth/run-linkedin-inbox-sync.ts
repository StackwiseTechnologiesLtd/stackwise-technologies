import { platformSessionCheck } from "@/lib/growth/connect-platform";
import type { GrowthSessionCookie } from "@/lib/growth/growth-session-cookie";
import {
  growthLinkedInInboxExtractInPage,
  type LinkedInInboxExtract,
} from "@/lib/growth/linkedin-inbox-extract-in-page";
import { upsertLinkedInSyncItems } from "@/lib/growth/linkedin-inbox-repository";
import { launchGrowthChromium } from "@/lib/growth/playwright-launch";
import { reportSessionHealth } from "@/lib/growth/repository";
import type { Page } from "playwright";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function applyStealth(page: Page) {
  await page.setExtraHTTPHeaders({ "Accept-Language": "en-US,en;q=0.9" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    // @ts-expect-error page context
    window.chrome = { runtime: {} };
  });
}

function validatePageUrl(url: string): { ok: boolean; error?: string } {
  if (url.includes("/login") || url.includes("/i/flow/login")) {
    return { ok: false, error: "Session expired — connect LinkedIn again" };
  }
  if (url.includes("checkpoint") || url.includes("challenge")) {
    return { ok: false, error: "LinkedIn verification required" };
  }
  return { ok: true };
}

export type LinkedInInboxSyncResult = {
  messages: number;
  notifications: number;
};

export async function syncLinkedInInboxWithPlaywright(
  cookies: GrowthSessionCookie[],
  userAgent: string | null,
): Promise<LinkedInInboxSyncResult> {
  if (process.env.NODE_ENV === "production" && process.env.GROWTH_LINKEDIN_SYNC !== "1") {
    throw new Error(
      "LinkedIn inbox sync runs on your machine with npm run dev or growth:linkedin-inbox — not on the production Worker.",
    );
  }

  const headless = process.env.GROWTH_HARVEST_HEADLESS === "1";
  const browser = await launchGrowthChromium({ headless });
  try {
    const context = await browser.newContext({
      userAgent: userAgent ?? undefined,
    });
    await context.addCookies(cookies);
    const page = await context.newPage();
    await applyStealth(page);

    await page.goto(platformSessionCheck.linkedin, {
      waitUntil: "domcontentloaded",
      timeout: 120_000,
    });
    await sleep(2500);
    const sessionCheck = validatePageUrl(page.url());
    if (!sessionCheck.ok) {
      await reportSessionHealth({
        platform: "linkedin",
        sessionStatus: "expired",
        lastError: sessionCheck.error,
      });
      throw new Error(sessionCheck.error ?? "LinkedIn session invalid");
    }

    await page.goto("https://www.linkedin.com/messaging/", {
      waitUntil: "domcontentloaded",
      timeout: 120_000,
    });
    await sleep(3000);
    const messaging = (await page.evaluate(
      growthLinkedInInboxExtractInPage,
    )) as LinkedInInboxExtract;

    await page.goto("https://www.linkedin.com/notifications/", {
      waitUntil: "domcontentloaded",
      timeout: 120_000,
    });
    await sleep(2500);
    const notifPage = (await page.evaluate(
      growthLinkedInInboxExtractInPage,
    )) as LinkedInInboxExtract;

    const messages = await upsertLinkedInSyncItems(
      messaging.messages.map((row) => ({
        itemKind: "message" as const,
        externalKey: row.externalKey,
        senderLabel: row.senderLabel,
        title: row.title,
        preview: row.preview,
        threadUrl: row.threadUrl,
        rawJson: row,
      })),
    );

    const notifications = await upsertLinkedInSyncItems(
      notifPage.notifications.map((row) => ({
        itemKind: "notification" as const,
        externalKey: row.externalKey,
        senderLabel: null,
        title: row.title,
        preview: row.preview,
        threadUrl: null,
        rawJson: row,
      })),
    );

    await reportSessionHealth({
      platform: "linkedin",
      sessionStatus: "active",
      lastError: null,
    });

    return { messages, notifications };
  } finally {
    await browser.close();
  }
}