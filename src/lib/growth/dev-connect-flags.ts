export function isLocalConnectHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  );
}

/** In-process Playwright connect (headed Chromium on the machine running Next). */
export function isDevConnectRuntimeEnabled(request?: Request): boolean {
  if (process.env.GROWTH_CONNECT_FORCE_LOCAL === "1") return true;
  if (process.env.GROWTH_CONNECT_USE_HOSTED_LOCAL === "1") return false;
  if (process.env.NODE_ENV === "development") return true;
  if (request) {
    try {
      const host = new URL(request.url).hostname;
      if (isLocalConnectHost(host)) return true;
    } catch {
      /* ignore */
    }
  }
  return false;
}