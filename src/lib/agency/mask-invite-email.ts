/** e.g. `client@acme.com` → `c***@acme.com` */
export function maskInviteEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const at = normalized.indexOf("@");
  if (at <= 0) return "***";
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at);
  const visible = local.slice(0, 1);
  return `${visible}***${domain}`;
}