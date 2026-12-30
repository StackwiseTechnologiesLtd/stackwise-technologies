"use client";

import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { IntegrationCredentialsPanel } from "@/components/admin/IntegrationCredentialsPanel";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { IntegrationAppMark } from "@/components/admin/IntegrationAppMark";
import { useToast } from "@/components/ToastProvider";
import {
  INTEGRATION_BROWSE_TABS,
  INTEGRATION_CATALOG,
  integrationActionHref,
  integrationMatchesBrowseTab,
  isIntegrationAppConnected,
  type IntegrationBrowseTab,
  type IntegrationAppFlags,
  type IntegrationCatalogApp,
  type IntegrationStatusRow,
} from "@/lib/admin/integration-catalog";
import { findPlatformCredential } from "@/lib/growth/platform-session";
import type { PlatformCredentialStatus } from "@/lib/growth/types";
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
  ADMIN_PANEL_PAD,
} from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

type StatusResponse = {
  services: IntegrationStatusRow[];
  ingestSecretConfigured: boolean;
  appFlags: IntegrationAppFlags;
  platformSessions: PlatformCredentialStatus[];
};

function statusLabel(app: IntegrationCatalogApp, connected: boolean): string {
  if (connected) return "Connected";
  if (app.statusFlag === "firecrawl") return "Add connection";
  return "Connect";
}

function platformSessionHint(
  app: IntegrationCatalogApp,
  platformSessions: PlatformCredentialStatus[],
): string | null {
  if (!app.statusPlatform) return null;
  const row = findPlatformCredential(platformSessions, app.statusPlatform);
  if (!row?.connected) return null;
  if (row.sessionStatus !== "active") {
    return row.lastError?.trim() || `Session ${row.sessionStatus}`;
  }
  const who = row.connectedAccountLabel?.trim();
  return who ? `Signed in as ${who}` : "Session saved (encrypted)";
}

export function IntegrationsWorkspace() {
  const toast = useToast();
  const [data, setData] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<"all" | "connected">("all");
  const [tab, setTab] = useState<IntegrationBrowseTab>("Recommended");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/integrations/status?probe=1");
      if (!res.ok) throw new Error("Could not load integrations");
      setData((await res.json()) as StatusResponse);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const services = data?.services ?? [];
  const platformSessions = data?.platformSessions ?? [];
  const flags: IntegrationAppFlags = data?.appFlags ?? {
    slack: false,
    paystack: false,
    firecrawl: false,
  };

  const connectedCount = INTEGRATION_CATALOG.filter((app) =>
    isIntegrationAppConnected(app, services, flags, platformSessions),
  ).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTEGRATION_CATALOG.filter((app) => {
      const connected = isIntegrationAppConnected(app, services, flags, platformSessions);
      if (scope === "connected" && !connected) return false;
      if (!integrationMatchesBrowseTab(app, tab)) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.action.toLowerCase().includes(q) ||
        app.detail.toLowerCase().includes(q)
      );
    });
  }, [flags, platformSessions, query, scope, services, tab]);

  const listTitle = useMemo(() => {
    if (query.trim()) return "Search results";
    if (tab === "Recommended") return "Recommended for the agency";
    if (tab === "All") return "All integrations";
    return `More in ${tab}`;
  }, [query, tab]);

  const openApp = INTEGRATION_CATALOG.find((app) => app.id === selectedId) ?? null;
  const openConnected = openApp
    ? isIntegrationAppConnected(openApp, services, flags, platformSessions)
    : false;

  return (
    <div className={`mx-auto max-w-6xl ${openApp ? "lg:pr-[min(24rem,38vw)]" : ""}`}>
      <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Integrations
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Connect tools Marc can read from today. Client-visible sends still go through
            Approvals. Webhook ingest:{" "}
            <code className="text-foreground/90">/api/admin/integrations/ingest</code>
          </p>
          {data ? (
            <p className="mt-2 text-xs text-muted">
              Ingest secret:{" "}
              {data.ingestSecretConfigured
                ? "configured"
                : "not set — Huginn/freehire webhooks will return 401"}
            </p>
          ) : null}
        </div>
        <AdminActionButton
          busy={loading}
          busyLabel="Refreshing…"
          onClick={() => void load()}
          className="w-full justify-center sm:w-auto"
        >
          Refresh
        </AdminActionButton>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`rounded-md px-2.5 py-1 text-sm ${
            scope === "all"
              ? "bg-[var(--admin-nav-active)] font-medium text-foreground"
              : "text-muted hover:text-foreground"
          }`}
          aria-pressed={scope === "all"}
          onClick={() => setScope("all")}
        >
          All {INTEGRATION_CATALOG.length}
        </button>
        <button
          type="button"
          className={`rounded-md px-2.5 py-1 text-sm ${
            scope === "connected"
              ? "bg-[var(--admin-nav-active)] font-medium text-foreground"
              : "text-muted hover:text-foreground"
          }`}
          aria-pressed={scope === "connected"}
          onClick={() => setScope("connected")}
        >
          Connected {connectedCount}
        </button>
        <div className="ml-auto flex rounded-md border border-[var(--admin-border)] p-0.5 text-xs">
          <button
            type="button"
            className={`rounded px-2 py-1 ${
              view === "cards"
                ? "bg-[var(--admin-nav-active)] text-foreground"
                : "text-muted"
            }`}
            aria-pressed={view === "cards"}
            onClick={() => setView("cards")}
          >
            Cards
          </button>
          <button
            type="button"
            className={`rounded px-2 py-1 ${
              view === "table"
                ? "bg-[var(--admin-nav-active)] text-foreground"
                : "text-muted"
            }`}
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            Table
          </button>
        </div>
      </div>

      <div
        className="-mx-1 mt-4 flex gap-1 overflow-x-auto border-b border-[var(--admin-border)] pb-px scrollbar-none"
        role="tablist"
        aria-label="Integration categories"
      >
        {INTEGRATION_BROWSE_TABS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            className={`-mb-px shrink-0 touch-manipulation rounded-t-md border-b-2 px-3 py-2.5 text-sm transition-colors sm:py-2 ${
              tab === item
                ? "border-[var(--admin-focus)] font-medium text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {view === "cards" ? (
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search integrations"
          aria-label="Search integrations"
          className={`${ADMIN_INPUT} mt-4 w-full max-w-full sm:max-w-sm`}
        />
      ) : null}

      {loading && !data ? (
        <p className="mt-8 text-sm text-muted">Loading integrations…</p>
      ) : view === "table" ? (
        <div className="mt-6">
          <AdminDataTable
            rows={filtered}
            rowKey={(app) => app.id}
            searchPlaceholder="Search integrations"
            onRefresh={load}
            defaultOrderBy="name"
            searchText={(app) => `${app.name} ${app.category} ${app.action}`}
            columns={[
              {
                id: "name",
                label: "Integration",
                sortValue: (app) => app.name,
                render: (app) => (
                  <button
                    type="button"
                    className="text-left hover:underline"
                    onClick={() => setSelectedId(app.id)}
                  >
                    {app.name}
                  </button>
                ),
              },
              {
                id: "category",
                label: "Category",
                sortValue: (app) => app.category,
                className: "text-muted",
                render: (app) => app.category,
              },
              {
                id: "status",
                label: "Status",
                sortValue: (app) =>
                  isIntegrationAppConnected(app, services, flags, platformSessions)
                    ? "Connected"
                    : "Not connected",
                className: "text-muted",
                render: (app) =>
                  isIntegrationAppConnected(app, services, flags, platformSessions)
                    ? "Connected"
                    : "Not connected",
              },
              {
                id: "open",
                label: " ",
                align: "right",
                render: (app) => {
                  const connected = isIntegrationAppConnected(app, services, flags, platformSessions);
                  const href = integrationActionHref(app, connected);
                  return (
                    <Link href={href} className="text-accent hover:underline">
                      {statusLabel(app, connected)}
                    </Link>
                  );
                },
              },
            ]}
          />
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-sm text-muted">
          {tab === "Recommended"
            ? "No recommended integrations match. Try the Connected filter or another tab."
            : tab === "All"
              ? "No integration matches that filter."
              : `Nothing else in ${tab} yet — check Recommended or All.`}
        </p>
      ) : (
        <section className="mt-6">
          <h2 className="sr-only">{listTitle}</h2>
          <p className="text-sm text-muted">{listTitle}</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((app) => {
              const connected = isIntegrationAppConnected(app, services, flags, platformSessions);
              const href = integrationActionHref(app, connected);
              const sessionHint = platformSessionHint(app, platformSessions);
              return (
                <li key={app.id}>
                  <article className={`${ADMIN_PANEL_PAD} flex h-full flex-col`}>
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        onClick={() => setSelectedId(app.id)}
                      >
                        <IntegrationAppMark mark={app.mark} />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">{app.name}</span>
                            {app.essential ? (
                              <span className="rounded-full border border-[var(--admin-border)] px-1.5 py-0.5 text-[10px] text-muted">
                                Essential
                              </span>
                            ) : null}
                            <span
                              className={`text-[10px] uppercase tracking-wide ${
                                connected ? "text-emerald-500" : "text-amber-500"
                              }`}
                            >
                              {connected ? "Connected" : "Not connected"}
                            </span>
                          </span>
                          <span className="mt-1 block text-sm text-foreground">{app.action}</span>
                        </span>
                      </button>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-muted">{app.detail}</p>
                    {sessionHint ? (
                      <p className="mt-1 text-xs text-muted">{sessionHint}</p>
                    ) : null}
                    <div className="mt-4 pt-2">
                      <Link
                        href={href}
                        className={
                          connected
                            ? `${ADMIN_BTN_SECONDARY} text-xs`
                            : `${ADMIN_BTN_PRIMARY} text-xs`
                        }
                      >
                        {statusLabel(app, connected)}
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <IntegrationCredentialsPanel />

      {openApp ? (
        <>
          <button
            type="button"
            className="fixed inset-0 top-12 z-30 bg-black/55 lg:hidden"
            aria-label="Close integration details"
            onClick={() => setSelectedId(null)}
          />
        <aside
          className="fixed inset-y-0 right-0 z-40 flex w-full max-w-none flex-col border-l border-[var(--admin-border)] bg-[var(--admin-canvas)] shadow-2xl max-lg:top-12 sm:max-w-md lg:top-14 lg:w-[min(100%,24rem)]"
          style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
          aria-label={`${openApp.name} details`}
        >
          <header className="flex items-start justify-between gap-3 border-b border-[var(--admin-border)] px-4 py-4">
            <div className="flex items-center gap-3">
              <IntegrationAppMark mark={openApp.mark} />
              <div>
                <p className="text-sm font-semibold">{openApp.name}</p>
                <p className="text-xs text-muted">{openApp.category}</p>
              </div>
            </div>
            <button
              type="button"
              className="grid size-8 place-items-center rounded-md text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
              aria-label="Close"
              onClick={() => setSelectedId(null)}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Status</p>
            <p className="mt-1 text-sm">
              {openConnected ? "Connected" : "Not connected — add a connection to enable Marc reads"}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-foreground">{openApp.detail}</p>
            <h2 className="mt-6 text-xs font-medium uppercase tracking-wide text-muted">
              What Marc can do
            </h2>
            <ul className="mt-2 space-y-2">
              {openApp.features.map((feature) => (
                <li
                  key={feature}
                  className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm"
                >
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-[var(--admin-border)] p-4">
            <Link
              href={integrationActionHref(openApp, openConnected)}
              className={`${ADMIN_BTN_PRIMARY} w-full justify-center`}
            >
              {statusLabel(openApp, openConnected)}
            </Link>
          </div>
        </aside>
        </>
      ) : null}
    </div>
  );
}