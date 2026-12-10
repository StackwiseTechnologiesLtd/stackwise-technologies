"use client";

import {
  BRAND_COMPONENT_CATEGORIES,
  BRAND_COMPONENT_ENTRIES,
  brandComponentCount,
  type BrandComponentCategory,
} from "@/lib/admin/brand-components-catalog";
import { getBrandComponentReactCode } from "@/lib/admin/brand-components-code";
import { ADMIN_BTN_GHOST, ADMIN_INPUT, ADMIN_PANEL } from "@/lib/ui/admin";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CopyReactButton } from "./CopyReactButton";
import {
  ShowcaseActions,
  ShowcaseAttentionRow,
  ShowcaseDataTable,
  ShowcaseDescriptionTable,
  ShowcaseDialogShell,
  ShowcaseEmptyState,
  ShowcaseFilterChips,
  ShowcaseFormFields,
  ShowcaseGroupedBarChart,
  ShowcaseKpiCard,
  ShowcaseLineAreaChart,
  ShowcaseMarcSurfaces,
  ShowcaseMetricDelta,
  ShowcasePageHeader,
  ShowcasePagination,
  ShowcasePanelSection,
  ShowcaseSkeletonCard,
  ShowcaseStackedBarChart,
  ShowcaseStatusPills,
  ShowcaseSubNav,
  ShowcaseSystemStatus,
  ShowcaseToastStatic,
} from "./showcase-parts";

const PREVIEWS: Record<string, () => React.ReactNode> = {
  "kpi-grid": () => <ShowcaseKpiCard />,
  "metric-delta": () => <ShowcaseMetricDelta />,
  "bar-chart-grouped": () => <ShowcaseGroupedBarChart />,
  "bar-chart-stacked": () => <ShowcaseStackedBarChart />,
  "line-area-chart": () => <ShowcaseLineAreaChart />,
  "panel-section": () => <ShowcasePanelSection />,
  "system-status": () => <ShowcaseSystemStatus />,
  "description-table": () => <ShowcaseDescriptionTable />,
  "data-table": () => <ShowcaseDataTable />,
  "status-pills": () => <ShowcaseStatusPills />,
  actions: () => <ShowcaseActions />,
  "form-fields": () => <ShowcaseFormFields />,
  "empty-state": () => <ShowcaseEmptyState />,
  pagination: () => <ShowcasePagination />,
  "attention-row": () => <ShowcaseAttentionRow />,
  "marc-surfaces": () => <ShowcaseMarcSurfaces />,
  toast: () => <ShowcaseToastStatic />,
  "page-header": () => <ShowcasePageHeader />,
  "sub-nav": () => <ShowcaseSubNav />,
  "filter-chips": () => <ShowcaseFilterChips />,
  "dialog-shell": () => <ShowcaseDialogShell />,
  "skeleton-row": () => <ShowcaseSkeletonCard />,
};

export function BrandComponentsLibrary() {
  const [category, setCategory] = useState<BrandComponentCategory>("all");
  const [query, setQuery] = useState("");
  const total = BRAND_COMPONENT_ENTRIES.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BRAND_COMPONENT_ENTRIES.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.source.toLowerCase().includes(q) ||
        (entry.system ?? "").toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="pb-16">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside className="shrink-0 lg:sticky lg:top-0 lg:w-56 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
          <p className="text-xs text-muted">
            Search <span className="tabular-nums text-foreground">{total}</span> items
          </p>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search components"
            aria-label="Search components"
            className={`${ADMIN_INPUT} mt-2`}
          />
          <nav className="mt-5 space-y-0.5" aria-label="Categories">
            <button
              type="button"
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                category === "all"
                  ? "bg-[var(--admin-nav-active)] text-foreground"
                  : "text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
              }`}
              onClick={() => setCategory("all")}
            >
              <span>All</span>
              <span className="tabular-nums text-xs opacity-70">{total}</span>
            </button>
            {BRAND_COMPONENT_CATEGORIES.filter((c) => c.id !== "all").map((item) => {
              const count = brandComponentCount(item.id);
              if (count === 0) return null;
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-[var(--admin-nav-active)] text-foreground"
                      : "text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
                  }`}
                  onClick={() => setCategory(item.id)}
                >
                  <span>{item.label}</span>
                  <span className="tabular-nums text-xs opacity-70">{count}</span>
                </button>
              );
            })}
          </nav>
          <p className="mt-6 text-[11px] leading-relaxed text-muted">
            Each card includes <strong className="font-medium text-foreground">Copy React</strong>{" "}
            — paste-ready TSX using{" "}
            <code className="text-foreground/80">--admin-*</code> tokens. Layout inspired by{" "}
            <a
              href="https://ingotui.com/components"
              className="text-accent underline underline-offset-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ingot UI
            </a>
            .
          </p>
          <Link
            href="/admin/brand-guidelines"
            className="mt-3 inline-block text-xs text-accent underline underline-offset-2"
          >
            Brand guidelines →
          </Link>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 border-b border-[var(--admin-border)] pb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Components
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Dashboard building blocks for Stackwise admin — live previews, copyable React, aligned with{" "}
              <code className="text-foreground/85">ADMIN_UI_STYLE_GUIDE.md</code>.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5 lg:hidden">
              {BRAND_COMPONENT_CATEGORIES.map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`${ADMIN_BTN_GHOST} !min-h-8 rounded-full border px-3 text-xs ${
                      active
                        ? "border-[var(--admin-border)] bg-[var(--admin-nav-active)] text-foreground"
                        : "border-transparent"
                    }`}
                    aria-pressed={active}
                    onClick={() => setCategory(item.id)}
                  >
                    {item.label}
                    {item.id !== "all" ? ` (${brandComponentCount(item.id)})` : ` (${total})`}
                  </button>
                );
              })}
            </div>
          </header>

          {filtered.length === 0 ? (
            <p className="text-sm text-muted">No component matches that filter.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {filtered.map((entry) => {
                const Preview = PREVIEWS[entry.id];
                const code = getBrandComponentReactCode(entry.id);
                return (
                  <li key={entry.id}>
                    <article className={`${ADMIN_PANEL} flex h-full flex-col`}>
                      <div className="relative flex min-h-[176px] flex-1 items-center justify-center border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] p-4">
                        {Preview ? Preview() : null}
                        <div className="absolute right-2 top-2 flex gap-1">
                          <CopyReactButton code={code} compact />
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-foreground">{entry.title}</h2>
                            <p className="mt-0.5 text-[11px] text-muted">{entry.system ?? "Stackwise"}</p>
                          </div>
                          <span className="shrink-0 rounded border border-[var(--admin-border)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                            {entry.category}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-muted">{entry.description}</p>
                        <p className="font-mono text-[10px] leading-snug text-muted/80">{entry.source}</p>
                        <div className="mt-auto pt-2">
                          <CopyReactButton code={code} />
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}