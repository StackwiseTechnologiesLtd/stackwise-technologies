import type { PortalAccess } from "@/lib/admin/portal-access";
import { portalPathAllowed } from "@/lib/admin/portal-access";

/** Whether a sidebar primary link should show for this access level. */
export function isAdminNavHrefAllowed(href: string, access: PortalAccess | null): boolean {
  if (!access) return false;
  if (access.kind === "owner") return true;
  if (href === "/admin/members") return false;
  if (href === "/admin" || href === "/admin/overview") {
    return portalPathAllowed(href, access);
  }
  return portalPathAllowed(href, access) || portalPathAllowed(`${href}/`, access);
}