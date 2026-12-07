"use client";

import { AdminNavIcon } from "@/components/admin/AdminNavIcon";
import { AdminNotificationsMenu } from "@/components/admin/AdminNotificationsMenu";
import { AdminUserAvatar } from "@/components/admin/AdminUserAvatar";
import Mark from "@/components/Mark";
import { useToast } from "@/components/ToastProvider";
import {
  adminNavSections,
  adminBreadcrumbArea,
  adminPageTitle,
  isNavActive,
  isNavChildActive,
} from "@/lib/admin/nav-meta";
import { isAdminNavHrefAllowed } from "@/lib/admin/nav-visibility";
import {
  portalPathAllowed,
  type PortalAccess,
} from "@/lib/admin/portal-access";
import type { PortalScopeId } from "@/lib/admin/portal-scopes";
import { SITE_NAME } from "@/lib/content";
import { ADMIN_NAV_LINK } from "@/lib/ui/admin";
import Link from "next/link";
import {
  getAdminSidebarCollapsed,
  getAdminSidebarCollapsedServerSnapshot,
  setAdminSidebarCollapsed,
  subscribeAdminSidebar,
} from "@/lib/admin/sidebar-preference";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, useState, type ReactNode } from "react";

function SidebarBrand({
  collapsed,
  areaLabel,
}: {
  collapsed: boolean;
  areaLabel: string;
}) {
  return (
    <div
      className={`flex h-12 shrink-0 items-center border-b border-[var(--admin-border)] ${collapsed ? "justify-center px-2" : "gap-2 px-4"
        }`}
    >
      <Mark className="size-7 shrink-0" gradientId="sw-mark-admin" />
      {!collapsed ? (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Stackwise</p>
          <p className="truncate text-[11px] text-muted">{areaLabel}</p>
        </div>
      ) : null}
    </div>
  );
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <AdminNavIcon
      name="panel-left"
      className={`size-[18px] transition-transform ${collapsed ? "rotate-180" : ""}`}
    />
  );
}

function SidebarNav({
  pathname,
  collapsed,
  onNavigate,
  portalAccess,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
  portalAccess: PortalAccess | null;
}) {
  const restrictOperator = portalAccess?.kind === "operator";

  return (
    <nav className="flex flex-col gap-4 px-2 py-3" aria-label="Admin">
      {adminNavSections.map((section) => {
        const visibleItems = section.items.filter((item) => {
          if (!restrictOperator || !portalAccess) return true;
          if (isAdminNavHrefAllowed(item.href, portalAccess)) return true;
          const nested =
            section.nestedUnder === item.href ? section.nestedChildren : null;
          if (!nested?.length) return false;
          return nested.some((child) => isAdminNavHrefAllowed(child.href, portalAccess));
        });
        if (visibleItems.length === 0) return null;
        return (
        <div key={section.id} className="flex flex-col gap-1">
          {!collapsed ? (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
              {section.label}
            </p>
          ) : (
            <p className="sr-only">{section.label}</p>
          )}
          {visibleItems.map((item) => {
            const nestedChildren =
              section.nestedUnder === item.href
                ? section.nestedChildren?.filter((child) => {
                    if (!restrictOperator || !portalAccess) return true;
                    return isAdminNavHrefAllowed(child.href, portalAccess);
                  })
                : null;
            const parentAllowed =
              !restrictOperator ||
              !portalAccess ||
              isAdminNavHrefAllowed(item.href, portalAccess);
            const active = isNavActive(pathname, item);
            return (
              <div key={item.href} className="flex flex-col gap-0.5">
                {parentAllowed ? (
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  onClick={onNavigate}
                  className={`${ADMIN_NAV_LINK} group/nav ${collapsed ? "justify-center px-2" : ""
                    } ${active
                      ? collapsed
                        ? "bg-[var(--admin-nav-active)] font-medium text-foreground"
                        : "border-l-2 border-[var(--admin-nav-active-border)] bg-[var(--admin-nav-active)] font-medium text-foreground"
                      : collapsed
                        ? "text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
                        : "border-l-2 border-transparent text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
                    }`}
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? "border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-accent"
                        : "border border-transparent text-[var(--admin-muted)] group-hover/nav:text-foreground"
                    }`}
                  >
                    <AdminNavIcon name={item.icon} />
                  </span>
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  {collapsed ? <span className="sr-only">{item.label}</span> : null}
                </Link>
                ) : collapsed ? (
                  <span className="sr-only">{item.label}</span>
                ) : null}
                {nestedChildren && !collapsed ? (
                  <div
                    className="ml-4 flex flex-col gap-0.5 border-l border-[var(--admin-border)] pl-2"
                    aria-label={section.label}
                  >
                    {nestedChildren.map((child) => {
                      const childActive = isNavChildActive(pathname, child);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={onNavigate}
                          className={`rounded-md px-2.5 py-1.5 text-[13px] ${childActive
                            ? "bg-[var(--admin-nav-active)] font-medium text-foreground"
                            : "text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
                            }`}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        );
      })}
    </nav>
  );
}

function SidebarFooter({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  return (
    <div
      className="shrink-0 border-t border-[var(--admin-border)] p-2"
      style={{
        paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
      }}
    >
      <button
        type="button"
        onClick={onToggleCollapse}
        className={`${ADMIN_NAV_LINK} w-full text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground ${collapsed ? "justify-center px-2" : ""
          }`}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : undefined}
      >
        <CollapseIcon collapsed={collapsed} />
        {!collapsed ? <span>Collapse sidebar</span> : null}
        {collapsed ? <span className="sr-only">Collapse sidebar</span> : null}
      </button>
    </div>
  );
}

function DesktopSidebar({
  pathname,
  collapsed,
  onToggleCollapse,
  areaLabel,
  portalAccess,
}: {
  pathname: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  areaLabel: string;
  portalAccess: PortalAccess | null;
}) {
  return (
    <aside
      className="hidden h-full max-h-full w-[var(--admin-sidebar-width)] shrink-0 flex-col border-r border-[var(--admin-border)] bg-[var(--admin-sidebar)] transition-[width] duration-200 ease-out lg:flex"
      style={{
        paddingTop: "max(0px, env(safe-area-inset-top))",
      }}
    >
      <SidebarBrand collapsed={collapsed} areaLabel={areaLabel} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
        <SidebarNav
          pathname={pathname}
          collapsed={collapsed}
          portalAccess={portalAccess}
        />
      </div>
      <SidebarFooter
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
      />
    </aside>
  );
}

export type AdminShellUser = {
  email: string;
  avatarUrl: string;
};

export function AdminShell({
  children,
  user,
}: {
  children: ReactNode;
  user: AdminShellUser | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const isLogin = pathname === "/admin/login";
  const [menuOpen, setMenuOpen] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(
    subscribeAdminSidebar,
    getAdminSidebarCollapsed,
    getAdminSidebarCollapsedServerSnapshot,
  );
  const pageTitle = adminPageTitle(pathname);
  const breadcrumbArea = adminBreadcrumbArea(pathname);
  const [portalAccess, setPortalAccess] = useState<PortalAccess | null>(null);

  useDeferredEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useDeferredEffect(() => {
    if (!user || isLogin) {
      setPortalAccess(null);
      return;
    }
    void fetch("/api/admin/portal-access")
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          kind?: PortalAccess["kind"];
          defaultRedirect?: string;
          allowedPathPrefixes?: string[];
          scopes?: PortalScopeId[];
          hasInstagram?: boolean;
          hasContentCalendar?: boolean;
        };
      })
      .then((data) => {
        if (!data?.kind || !user) return;
        const access: PortalAccess = {
          kind: data.kind,
          email: user.email,
          allowedPathPrefixes: data.allowedPathPrefixes ?? [],
          scopes: data.scopes ?? [],
          defaultRedirect: data.defaultRedirect ?? "/admin",
          hasInstagram: Boolean(data.hasInstagram),
          hasContentCalendar: Boolean(data.hasContentCalendar),
        };
        setPortalAccess(access);
        if (access.kind !== "operator") return;
        const onLogin =
          pathname === "/admin/login" || pathname.startsWith("/admin/login/");
        if (!portalPathAllowed(pathname, access) && !onLogin) {
          router.replace(access.defaultRedirect);
        }
      });
  }, [user, isLogin, pathname, router]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function toggleSidebar() {
    setAdminSidebarCollapsed(!sidebarCollapsed);
  }

  async function logout() {
    try {
      const res = await fetch("/api/admin/logout", { method: "POST" });
      if (!res.ok) throw new Error("Sign out failed");
      router.push("/admin/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  }

  if (isLogin) {
    return (
      <div className="admin-login min-h-screen bg-[var(--admin-canvas)] text-foreground">
        {children}
      </div>
    );
  }

  return (
    <div
      className={`admin-shell flex h-dvh max-h-dvh overflow-hidden bg-[var(--admin-canvas)] text-foreground ${sidebarCollapsed ? "admin-sidebar-collapsed" : ""
        }`}
    >
      <DesktopSidebar
        pathname={pathname}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        areaLabel={breadcrumbArea}
        portalAccess={portalAccess}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header
          className="sticky top-0 z-40 flex h-12 items-center justify-between gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-sidebar)]/90 px-3 backdrop-blur-md sm:gap-3 sm:px-4"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 shrink-0 touch-manipulation items-center justify-center rounded-md border border-[var(--admin-border)] lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="admin-mobile-drawer"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
              <AdminNavIcon
                name={menuOpen ? "close" : "menu"}
                className="size-[18px] text-foreground"
              />
            </button>
            <nav
              className="flex min-w-0 items-center gap-1 text-muted sm:gap-1.5"
              aria-label="Breadcrumb"
            >
              <span className="hidden max-w-[8rem] truncate md:inline lg:max-w-none">
                {SITE_NAME}
              </span>
              <span className="hidden opacity-40 md:inline">/</span>
              <span className="hidden md:inline">{breadcrumbArea}</span>
              <span className="hidden opacity-40 md:inline">/</span>
              <span className="min-w-0 truncate font-medium text-foreground">
                {pageTitle}
              </span>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <AdminNotificationsMenu
              show={
                Boolean(user) &&
                (portalAccess?.kind === "owner" || Boolean(portalAccess?.hasContentCalendar))
              }
            />
            {user ? (
              <AdminUserAvatar
                email={user.email}
                avatarUrl={user.avatarUrl}
                onSignOut={() => void logout()}
              />
            ) : null}
          </div>
        </header>

        {menuOpen ? (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 bg-black/55 lg:hidden"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            />
            <aside
              id="admin-mobile-drawer"
              className="fixed inset-y-0 left-0 z-50 flex h-dvh max-h-dvh w-[min(100vw-2.5rem,17rem)] max-w-[85vw] flex-col border-r border-[var(--admin-border)] bg-[var(--admin-sidebar)] shadow-2xl lg:hidden"
              style={{
                paddingTop: "max(0px, env(safe-area-inset-top))",
              }}
            >
              <SidebarBrand collapsed={false} areaLabel={breadcrumbArea} />
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
                <SidebarNav
                  pathname={pathname}
                  collapsed={false}
                  portalAccess={portalAccess}
                  onNavigate={() => setMenuOpen(false)}
                />
              </div>
            </aside>
          </>
        ) : null}

        <main
          className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:px-6 sm:py-8 lg:px-10"
          style={{
            paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
          }}
        >
          <div
            className={`mx-auto w-full min-w-0 ${pathname === "/admin" ? "max-w-[88rem]" : "max-w-6xl"}`}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
