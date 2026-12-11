import { isDevConnectRuntimeEnabled } from "@/lib/growth/dev-connect-flags";
import type { ConnectMode } from "@/lib/growth/types";

import type { BrowserWorker } from "@cloudflare/puppeteer";

type BrowserBindingEnv = { BROWSER?: BrowserWorker };

export function siteOrigin(request: Request): string {
  const requestOrigin = new URL(request.url).origin;
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()?.replace(/\/$/, "");
  if (!configured) return requestOrigin;

  try {
    const cfg = new URL(configured);
    const req = new URL(request.url);
    const localHost = (host: string) =>
      host === "localhost" || host === "127.0.0.1" || host === "[::1]";
    // Firecrawl often uses :3002 while Next runs on :3000 — connect must hit the live origin.
    if (localHost(cfg.hostname) && localHost(req.hostname) && cfg.origin !== req.origin) {
      return requestOrigin;
    }
  } catch {
    return configured;
  }

  return configured;
}

export async function resolveGrowthConnect(
  request: Request,
): Promise<{ mode: ConnectMode; viewerBaseUrl: string }> {
  const origin = siteOrigin(request);

  const remoteBase = process.env.GROWTH_CONNECT_VIEWER_BASE?.trim();
  if (remoteBase) {
    return {
      mode: "relay",
      viewerBaseUrl: `${origin}/api/admin/growth/connect/relay`,
    };
  }

  if (isDevConnectRuntimeEnabled(request)) {
    return {
      mode: "local",
      viewerBaseUrl: `${origin}/api/admin/growth/connect/dev`,
    };
  }

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    if ((env as BrowserBindingEnv).BROWSER) {
      return {
        mode: "hosted",
        viewerBaseUrl: `${origin}/api/admin/growth/connect/browser`,
      };
    }
  } catch {
    /* next dev without worker bindings */
  }

  return {
    mode: "hosted",
    viewerBaseUrl: `${origin}/api/admin/growth/connect/browser`,
  };
}
