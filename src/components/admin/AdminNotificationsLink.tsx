"use client";

import { AdminNavIcon } from "@/components/admin/AdminNavIcon";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNotificationsLink({ show }: { show: boolean }) {
  const pathname = usePathname();
  if (!show) return null;

  const active =
    pathname === "/admin/notifications" || pathname.startsWith("/admin/notifications/");

  return (
    <Link
      href="/admin/notifications"
      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border touch-manipulation transition-colors ${
        active
          ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_12%,var(--admin-surface))] text-foreground"
          : "border-[var(--admin-border)] text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
      }`}
      aria-current={active ? "page" : undefined}
      title="Notification settings"
    >
      <span className="sr-only">Notification settings</span>
      <AdminNavIcon name="bell" className="size-[18px]" />
    </Link>
  );
}