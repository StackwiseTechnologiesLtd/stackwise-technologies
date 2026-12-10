"use client";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  BRAND_COMPONENT_CATEGORIES,
  BRAND_COMPONENT_ENTRIES,
  type BrandComponentCategory,
} from "@/lib/admin/brand-components-catalog";
import { ADMIN_BTN_GHOST, ADMIN_INPUT, ADMIN_PANEL } from "@/lib/ui/admin";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ShowcaseActions,
  ShowcaseAttentionRow,
  ShowcaseDataTable,
  ShowcaseDescriptionTable,
  ShowcaseEmptyState,
  ShowcaseFormFields,
  ShowcaseKpiCard,
  ShowcaseMarcSurfaces,
  ShowcaseMetricDelta,
  ShowcasePagination,
  ShowcasePanelSection,
  ShowcaseStatusPills,
  ShowcaseSystemStatus,
  ShowcaseToastStatic,
} from "./showcase-parts";

const PREVIEWS: Record<string, () => React.ReactNode> = {
  "kpi-grid": () => <ShowcaseKpiCard />,
  "metric-delta": () => <ShowcaseMetricDelta />,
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
};

export function BrandComponentsLibrary() {
  const [category, setCategory] = useState<BrandComponentCategory>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BRAND_COMPONENT_ENTRIES.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.source.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="pb-16">
      <AdminPageHeader
        title="Components"
        description={
          <>
            Stackwise admin UI building blocks — live previews on{" "}
            <code className="text-foreground/90">--admin-*</code> tokens. Use with{" "}
            <Link href="/admin/brand-guidelines" className="text-accent underline underline-offset-2">
              brand guidelines
            </Link>{" "}
            for client portals and{" "}
            <a
              href="https://ingotui.com/components"
              className="text-accent underline underline-offset-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ingot UI
            </a>{" "}
            for layout inspiration (reimplement with our tokens, do not paste hex).
          </>
        }
        meta={
          <p className="text-xs text-muted">
            Style reference:{" "}
            <code className="text-foreground/80">docs/engineering/ADMIN_UI_STYLE_GUIDE.md</code>
          </p>
        }
      />

      <div className="sticky top-0 z-10 -mx-1 mb-6 flex flex-col gap-3 border-b border-[var(--admin-border)] bg-[var(--admin-canvas)]/95 px-1 pb-4 pt-1 backdrop-blur-sm">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search components"
          aria-label="Search components"
          className={`${ADMIN_INPUT} max-w-md`}
        />
        <div className="flex flex-wrap gap-1.5">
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
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted">No component matches that filter.</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((entry) => {
            const Preview = PREVIEWS[entry.id];
            return (
              <li key={entry.id}>
                <article className={ADMIN_PANEL}>
                  <div className="flex min-h-[168px] items-center justify-center border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] p-4">
                    {Preview ? Preview() : null}
                  </div>
                  <div className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-semibold text-foreground">{entry.title}</h2>
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted">
                        {entry.category}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">{entry.description}</p>
                    <p className="font-mono text-[11px] leading-snug text-muted/90">{entry.source}</p>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}