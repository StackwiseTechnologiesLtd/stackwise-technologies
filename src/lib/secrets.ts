/** Shared server secret for HMAC signing (connect tokens, OAuth state, credential crypto). */
export function getAppSecret(): string {
  const candidates = [
    process.env.KPAY_WEBHOOK_SECRET,
    process.env.KPAY_SECRET_KEY,
    process.env.GROWTH_CONNECTOR_SECRET,
    process.env.ADMIN_SESSION_SECRET,
    process.env.GROWTH_CONNECT_TOKEN_SECRET,
  ];
  for (const value of candidates) {
    const secret = value?.trim();
    if (secret && secret.length >= 32) return secret;
  }
  throw new Error(
    "Configure KPAY_WEBHOOK_SECRET, GROWTH_CONNECTOR_SECRET, or ADMIN_SESSION_SECRET (32+ characters) for app signing.",
  );
}
