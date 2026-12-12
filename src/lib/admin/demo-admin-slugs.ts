/** Seeded UI samples (`scripts/seed-agreement-demos.mjs`) — exclude from operator metrics. */
export function isDemoAdminSlug(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return slug.trim().toLowerCase().startsWith("demo-");
}

export const DEMO_CONTRACT_IDS = [
  "11111111-1111-4111-8111-111111111101",
  "11111111-1111-4111-8111-111111111102",
  "11111111-1111-4111-8111-111111111103",
] as const;