import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

// R2 incremental cache (binding NEXT_INC_CACHE_R2_BUCKET, prefix from
// NEXT_INC_CACHE_R2_PREFIX) so ISR/static marketing pages are served from
// cache instead of re-rendering in the Worker on every request. Without
// this OpenNext falls back to dummy caches.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
});
