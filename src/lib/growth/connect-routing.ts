import { isDevConnectRuntimeEnabled } from "@/lib/growth/dev-connect-flags";
import type { ConnectMode } from "@/lib/growth/types";

import type { BrowserWorker } from "@cloudflare/puppeteer";

type BrowserBindingEnv = { BROWSER?: BrowserWorker };

export function siteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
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
