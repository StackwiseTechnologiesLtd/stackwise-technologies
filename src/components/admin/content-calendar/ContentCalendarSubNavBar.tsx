"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { contentCalendarPortalNav } from "@/lib/admin/content-calendar-nav";
import { isNavChildActive } from "@/lib/admin/nav-meta";

export function ContentCalendarSubNavBar({
  access,
}: {
  access: { canManageTeam: boolean };
}) {
  const pathname = usePathname();
  const items = contentCalendarPortalNav.filter((item) => {
    if (item.href === "/admin/content-calendar/team" && !access.canManageTeam) {
      return false;
    }
    return true;
  });

  return (
    <nav
      className="-mx-1 flex gap-1 overflow-x-auto border-b border-[var(--admin-border)] pb-px scrollbar-none"
      aria-label="Content calendar"
    >
      {items.map((item) => {
        const child = { href: item.href, label: item.label, match: "prefix" as const };
        const active =
          item.href === "/admin/content-calendar"
            ? pathname === item.href
            : isNavChildActive(pathname, child);
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.description}
            className={`shrink-0 rounded-t-md border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:border-[var(--admin-border)] hover:text-foreground"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}