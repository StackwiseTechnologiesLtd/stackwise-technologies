import { sessionCookieName } from "@/lib/growth/connect-platform";
import type { GrowthPlatform } from "@/lib/growth/types";
import type { BrowserContext } from "playwright";

const LINKEDIN_COOKIE_URLS = [
  "https://www.linkedin.com",
  "https://www.linkedin.com/feed/",
];

const X_COOKIE_URLS = ["https://x.com", "https://twitter.com"];

/** True when the platform session cookie is present (handles domain-scoped cookies). */
export async function hasPlatformSessionCookie(
  context: BrowserContext,
  platform: GrowthPlatform,
): Promise<boolean> {
  const name = sessionCookieName[platform];
  const urls = platform === "linkedin" ? LINKEDIN_COOKIE_URLS : X_COOKIE_URLS;

  for (const url of urls) {
    const scoped = await context.cookies(url);
    if (scoped.some((c) => c.name === name && c.value)) return true;
  }

  const all = await context.cookies();
  return all.some((c) => c.name === name && c.value);
}

export async function waitForPlatformSessionCookie(
  context: BrowserContext,
  platform: GrowthPlatform,
  timeoutMs = 600_000,
  pollMs = 2000,
): Promise<boolean> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await hasPlatformSessionCookie(context, platform)) return true;
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  return false;
}