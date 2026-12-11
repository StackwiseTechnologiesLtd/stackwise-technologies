import type { GrowthPlatform, PlatformCredentialStatus } from "@/lib/growth/types";

export function findPlatformCredential(
  sessions: PlatformCredentialStatus[] | undefined,
  platform: GrowthPlatform,
): PlatformCredentialStatus | undefined {
  return sessions?.find((row) => row.platform === platform);
}

/** True when we have an encrypted cookie saved and health is active. */
export function isPlatformSessionActive(
  sessions: PlatformCredentialStatus[] | undefined,
  platform: GrowthPlatform,
): boolean {
  const row = findPlatformCredential(sessions, platform);
  return Boolean(row?.connected && row.sessionStatus === "active");
}