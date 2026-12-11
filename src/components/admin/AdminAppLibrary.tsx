"use client";

import { AdminDataTable } from "@/components/admin/AdminDataTable";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Category = "Communication" | "Finance" | "Pipeline" | "Search";
type Mark = "slack" | "paystack" | "instagram" | "linkedin" | "x" | "firecrawl" | "huginn" | "freehire";

type LibraryApp = {
  name: string;
  href: string;
  category: Category;
  action: string;
  detail: string;
  features: string[];
  essential?: boolean;
  recommended?: boolean;
  mark: Mark;
  statusIds?: string[];
};

const APPS: LibraryApp[] = [
  {
    name: "Slack",
    href: "/admin/growth/settings",
    category: "Communication",
    action: "Morning notes and the yes or no before a send",
    detail: "Marc’s morning note, and the approval ask before a client email goes out.",
    features: ["Post the morning standup", "Ask before outreach goes out"],
    essential: true,
    recommended: true,
    mark: "slack",
  },
  {
    name: "Paystack",
    href: "/admin/payment-links",
    category: "Finance",
    action: "Payment links, subscriptions, and cleared money",
    detail: "Payment links, subscriptions, and the money that has actually cleared.",
    features: ["Open a payment link", "See subscriptions that have cleared"],
    essential: true,
    recommended: true,
    mark: "paystack",
  },
  {
    name: "Instagram",
    href: "/admin/instagram",
    category: "Communication",
    action: "See comment and DM delivery",
    detail: "Comment and DM delivery through Meta. Marc can see it. He does not reply yet.",
    features: ["See whether a Meta app is connected", "Read delivery. He does not reply"],
    recommended: true,
    mark: "instagram",
    statusIds: ["instagram"],
  },
  {
    name: "LinkedIn",
    href: "/admin/growth/linkedin",
    category: "Pipeline",
    action: "Harvested conversations and job posts",
    detail: "Harvested conversations and job posts already in the pipeline.",
    features: ["See harvested conversations", "See job posts already ingested"],
    recommended: true,
    mark: "linkedin",
    statusIds: ["harvest", "linkedin_jobs"],
  },
  {
    name: "X",
    href: "/admin/growth/inbox",
    category: "Communication",
    action: "Posts and hiring replies in the inbox",
    detail: "Posts and hiring replies pulled into the inbox.",
    features: ["See posts pulled into the inbox"],
    mark: "x",
    statusIds: ["harvest"],
  },
  {
    name: "Firecrawl",
    href: "/admin/growth/discover",
    category: "Search",
    action: "Web search for a company to write to",
    detail: "The web search Marc uses when he looks for a company to write to.",
    features: ["Search the web for a company", "Draft only after you approve the send"],
    mark: "firecrawl",
  },
  {
    name: "Huginn",
    href: "/admin/growth/connect",
    category: "Pipeline",
    action: "Webhook leads from agents beside this admin",
    detail: "Webhook leads from the agents you run beside this admin.",
    features: ["See leads that arrived by webhook"],
    mark: "huginn",
    statusIds: ["huginn"],
  },
  {
    name: "freehire",
    href: "/admin/growth/jobs",
    category: "Pipeline",
    action: "Job posts in the jobs inbox",
    detail: "Job posts ingested into the jobs inbox.",
    features: ["See job posts that were ingested"],
    mark: "freehire",
    statusIds: ["freehire"],
  },
];

const CATEGORIES: Array<"All" | Category> = ["All", "Communication", "Finance", "Pipeline", "Search"];

type ServiceStatus = {
  id: string;
  configured: boolean;
  lastEventAt?: string | null;
  lastSuccessAt?: string | null;
};

function Mark({ mark }: { mark: Mark }) {
  const box = "grid size-8 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white";
  if (mark === "slack") {
    return (
      <span className={`${box} bg-[#4A154B]`} aria-hidden>
        <svg viewBox="0 0 24 24" className="size-5">
          <path fill="#E01E5A" d="M6 15a2 2 0 1 1-2-2h2v2z" />
          <path fill="#E01E5A" d="M7 15a2 2 0 0 1 2-2h2v6a2 2 0 1 1-4 0v-4z" />
          <path fill="#36C5F0" d="M9 6a2 2 0 1 1 2-2v2H9z" />
          <path fill="#36C5F0" d="M9 7a2 2 0 0 1 2 2v2H5a2 2 0 1 1 0-4h4z" />
          <path fill="#2EB67D" d="M18 9a2 2 0 1 1 2 2h-2V9z" />
          <path fill="#2EB67D" d="M17 9a2 2 0 0 1-2 2H13V5a2 2 0 1 1 4 0v4z" />
          <path fill="#ECB22E" d="M15 18a2 2 0 1 1-2 2v-2h2z" />
          <path fill="#ECB22E" d="M15 17a2 2 0 0 1-2-2v-2h6a2 2 0 1 1 0 4h-4z" />
        </svg>
      </span>
    );
  }
  if (mark === "paystack") return <span className={`${box} bg-[#00C3F7] text-[#041E37]`}>P</span>;
  if (mark === "instagram") {
    return (
      <span className={box} style={{ background: "linear-gradient(135deg,#f9ce34,#ee2a7b 55%,#6228d7)" }} aria-hidden>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="white" strokeWidth="1.8">
          <rect x="4" y="4" width="16" height="16" rx="5" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      </span>
    );
  }
  if (mark === "linkedin") return <span className={`${box} bg-[#0A66C2] text-[13px]`}>in</span>;
  if (mark === "x") return <span className={`${box} bg-black ring-1 ring-white/15`}>𝕏</span>;
  if (mark === "firecrawl") return <span className={`${box} bg-[#f97316]`}>F</span>;
  if (mark === "huginn") return <span className={`${box} bg-[#7c3aed]`}>H</span>;
  return <span className={`${box} bg-[#16a34a]`}>fh</span>;
}

function isConnected(app: LibraryApp, services: ServiceStatus[]): boolean {
  if (!app.statusIds?.length) return false;
  return app.statusIds.some((id) => {
    const service = services.find((item) => item.id === id);
    if (!service?.configured) return false;
    // Harvest rows are marked configured because the pipeline exists.
    // Connected means something has actually arrived.
    if (id === "harvest" || id === "linkedin_jobs") {
      return Boolean(service.lastSuccessAt || service.lastEventAt);
    }
    return true;
  });
}

export function AdminAppLibrary({ onBack }: { onBack: () => void }) {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [scope, setScope] = useState<"all" | "connected">("all");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [selected, setSelected] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/integrations/status");
      const json = (await res.json()) as { error?: string; services?: ServiceStatus[] };
      if (!res.ok) throw new Error(json.error ?? "Could not load connection status");
      setServices(json.services ?? []);
      setStatusError(null);
    } catch (err: unknown) {
      setStatusError(err instanceof Error ? err.message : "Could not load connection status");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/integrations/status");
        const json = (await res.json()) as { error?: string; services?: ServiceStatus[] };
        if (cancelled) return;
        if (!res.ok) throw new Error(json.error ?? "Could not load connection status");
        setServices(json.services ?? []);
        setStatusError(null);
      } catch (err: unknown) {
        if (!cancelled) {
          setStatusError(
            err instanceof Error ? err.message : "Could not load connection status",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const connectedCount = APPS.filter((app) => isConnected(app, services)).length;
  const listed = useMemo(() => {
    return APPS.filter((app) => {
      if (scope === "connected" && !isConnected(app, services)) return false;
      if (category !== "All" && app.category !== category) return false;
      return true;
    });
  }, [category, scope, services]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return APPS.filter((app) => {
      if (scope === "connected" && !isConnected(app, services)) return false;
      if (category !== "All" && app.category !== category) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.action.toLowerCase().includes(q) ||
        app.detail.toLowerCase().includes(q)
      );
    });
  }, [category, query, scope, services]);

  const groups = useMemo(() => {
    if (category !== "All" || query.trim()) {
      return [{ title: category === "All" ? "Results" : category, apps: filtered }];
    }
    const recommended = filtered.filter((app) => app.recommended);
    const rest = CATEGORIES.filter((item) => item !== "All")
      .map((title) => ({ title, apps: filtered.filter((app) => app.category === title) }))
      .filter((group) => group.apps.length > 0);
    return [{ title: "Recommended", apps: recommended }, ...rest];
  }, [category, filtered, query]);

  const openApp = APPS.find((app) => app.name === selected) ?? null;

  return (
    <div className={`text-[#fafafa] ${openApp ? "lg:pr-[400px]" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" className="text-sm text-[#8a8a8a] hover:text-white" onClick={onBack}>
            Agents
          </button>
          <h1 className="text-sm text-white">App library</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {view === "cards" ? (
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search apps"
              aria-label="Search apps"
              className="h-8 w-52 rounded-lg border border-white/10 bg-transparent px-3 text-sm outline-none placeholder:text-[#6f6f6f]"
            />
          ) : null}
          <div className="flex rounded-md border border-white/10 p-0.5 text-xs">
            <button
              type="button"
              className={`rounded px-2 py-1 ${view === "cards" ? "bg-white/10 text-white" : "text-[#8a8a8a]"}`}
              aria-pressed={view === "cards"}
              onClick={() => setView("cards")}
            >
              Cards
            </button>
            <button
              type="button"
              className={`rounded px-2 py-1 ${view === "table" ? "bg-white/10 text-white" : "text-[#8a8a8a]"}`}
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          className={`rounded-md px-2 py-1 ${scope === "all" ? "bg-white/10 text-white" : "text-[#8a8a8a] hover:text-white"}`}
          aria-pressed={scope === "all"}
          onClick={() => setScope("all")}
        >
          All apps {APPS.length}
        </button>
        <button
          type="button"
          className={`rounded-md px-2 py-1 ${scope === "connected" ? "bg-white/10 text-white" : "text-[#8a8a8a] hover:text-white"}`}
          aria-pressed={scope === "connected"}
          onClick={() => setScope("connected")}
        >
          Connected {connectedCount}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            className={`rounded-lg border px-3 py-1 text-xs ${
              category === item ? "border-white/30 bg-white/10 text-white" : "border-white/10 text-[#a3a3a3] hover:text-white"
            }`}
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {statusError ? <p className="mt-3 text-sm text-[#f0a0a0]">{statusError}</p> : null}

      {view === "table" ? (
        <div className="mt-6">
          <AdminDataTable
            rows={listed}
            rowKey={(app) => app.name}
            searchPlaceholder="Search apps"
            onRefresh={loadStatus}
            defaultOrderBy="name"
            searchText={(app) => `${app.name} ${app.category} ${app.action} ${app.detail}`}
            columns={[
              {
                id: "name",
                label: "Application",
                sortValue: (app) => app.name,
                render: (app) => (
                  <button type="button" className="text-left hover:underline" onClick={() => setSelected(app.name)}>
                    {app.name}
                  </button>
                ),
              },
              {
                id: "category",
                label: "Category",
                sortValue: (app) => app.category,
                className: "text-[#a3a3a3]",
                render: (app) => app.category,
              },
              {
                id: "status",
                label: "Status",
                sortValue: (app) => (isConnected(app, services) ? "Connected" : "Not connected"),
                className: "text-[#a3a3a3]",
                render: (app) => (isConnected(app, services) ? "Connected" : "Not connected"),
              },
              {
                id: "open",
                label: " ",
                align: "right",
                render: (app) => (
                  <Link href={app.href} className="text-white hover:underline">
                    {isConnected(app, services) ? "Open" : "Connect"}
                  </Link>
                ),
              },
            ]}
          />
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-sm text-[#8a8a8a]">No application matches that.</p>
      ) : (
        <div className="mt-6 space-y-8">
          {groups.map((group) =>
            group.apps.length === 0 ? null : (
              <section key={group.title}>
                <h2 className="text-sm text-[#a3a3a3]">{group.title}</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.apps.map((app) => {
                    const connected = isConnected(app, services);
                    return (
                      <li key={`${group.title}-${app.name}`}>
                        <div className="flex h-full flex-col rounded-lg border border-white/10 bg-[#171717] p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                          <div className="flex items-start gap-2">
                            <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setSelected(app.name)}>
                              <Mark mark={app.mark} />
                              <span className="min-w-0">
                                <span className="flex items-center gap-2">
                                  <span className="text-sm font-medium">{app.name}</span>
                                  {app.essential ? (
                                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-[#d4d4d4]">Essential</span>
                                  ) : null}
                                </span>
                              </span>
                            </button>
                            <Link
                              href={app.href}
                              className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs ${
                                connected ? "border-white/15 text-[#d4d4d4]" : "border-white/10 text-white hover:bg-white/5"
                              }`}
                            >
                              {connected ? "Connected" : "Connect"}
                            </Link>
                          </div>
                          <button type="button" className="mt-3 text-left" onClick={() => setSelected(app.name)}>
                            <span className="block text-sm text-[#fafafa]">{app.action}</span>
                            <span className="mt-1 line-clamp-2 block text-xs leading-snug text-[#8a8a8a]">{app.detail}</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ),
          )}
        </div>
      )}

      {openApp ? (
        <aside className="fixed top-14 right-0 bottom-0 z-30 flex w-[min(100%,380px)] flex-col border-l border-white/10 bg-[#0c0c0c] shadow-2xl">
          <header className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <Mark mark={openApp.mark} />
              <div>
                <p className="text-sm font-medium">{openApp.name}</p>
                <p className="text-xs text-[#8a8a8a]">{openApp.category}</p>
              </div>
            </div>
            <button
              type="button"
              className="grid size-8 place-items-center rounded-md text-[#8a8a8a] hover:bg-white/5 hover:text-white"
              aria-label="Close application"
              onClick={() => setSelected(null)}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <p className="text-xs text-[#8a8a8a]">{isConnected(openApp, services) ? "Connected" : "Not connected"}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#f5f5f5]">{openApp.detail}</p>
            <h2 className="mt-6 text-xs tracking-wide text-[#8a8a8a]">What Marc can do</h2>
            <ul className="mt-2 space-y-2">
              {openApp.features.map((feature) => (
                <li key={feature} className="rounded-lg border border-white/10 bg-[#171717] px-3 py-2 text-sm">
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-white/10 p-4">
            <Link
              href={openApp.href}
              className="inline-flex h-9 items-center rounded-md bg-[#fafafa] px-3 text-sm text-[#0a0a0a]"
            >
              {isConnected(openApp, services) ? "Open" : "Connect"}
            </Link>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
