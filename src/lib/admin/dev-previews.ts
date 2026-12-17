/**
 * Fixture/sample admin surfaces (email gallery, delivery samples, seeded demo rows).
 * Local `next dev` only unless ADMIN_DEV_PREVIEWS=1 (e.g. staging).
 */
export function isAdminDevPreviewsEnabled(): boolean {
  if (process.env.ADMIN_DEV_PREVIEWS === "1") return true;
  return process.env.NODE_ENV === "development";
}