"use client";

import "@/styles/admin/component-library-gallery.css";

import {
  COMPONENT_LIBRARY_QUICK_TABS,
  type ComponentLibraryHub,
  hubLabel,
} from "@/lib/admin/component-library-nav";
import {
  STACKWISE_COMPONENT_ENTRIES,
  stackwiseComponentCount,
} from "@/lib/admin/stackwise-component-catalog";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ComponentLibraryCard } from "./ComponentLibraryCard";
import { ComponentLibraryHubEmpty, ComponentLibraryNav } from "./ComponentLibraryNav";
import { ComponentLibraryPlaygroundModal } from "./ComponentLibraryPlaygroundModal";
import { StackwiseComponentPlayground, StackwiseComponentThumbnail } from "./stackwise-previews";

type OpenEntry = { slug: string; title: string; description: string };

export function BrandComponentsLibrary() {
  const [hub, setHub] = useState<ComponentLibraryHub>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<OpenEntry | null>(null);

  const localTotal = STACKWISE_COMPONENT_ENTRIES.length;
  const localCountForHub = (id: ComponentLibraryHub) => stackwiseComponentCount(id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STACKWISE_COMPONENT_ENTRIES.filter((entry) => {
      if (hub !== "all" && hub !== "design-systems" && hub !== "templates" && entry.hub !== hub) {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.slug.toLowerCase().includes(q)
      );
    });
  }, [query, hub]);

  const showSpecialHub = hub === "design-systems" || hub === "templates";

  return (
    <div className="pb-16">
      <ComponentLibraryPlaygroundModal
        open={open !== null}
        slug={open?.slug}
        title={open?.title ?? ""}
        description={open?.description}
        onClose={() => setOpen(null)}
      >
        {open ? <StackwiseComponentPlayground key={open.slug} slug={open.slug} /> : null}
      </ComponentLibraryPlaygroundModal>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="sw-gal-sidebar shrink-0 lg:sticky lg:top-0 lg:w-[232px] lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
          <ComponentLibraryNav
            hub={hub}
            onHubChange={setHub}
            localTotal={localTotal}
            localCountForHub={localCountForHub}
          />
          <Link
            href="/admin/brand-guidelines"
            className="mt-4 inline-block text-[11px] text-accent underline underline-offset-2"
          >
            Brand guidelines →
          </Link>
        </aside>

        <div className="sw-gallery min-w-0 flex-1 px-4 pb-8 pt-5 sm:px-6">
          <header className="mb-6">
            <h1 className="sw-gal-title">Components</h1>
            <p className="sw-gal-sub mt-2">
              Stackwise admin UI from{" "}
              <strong className="font-medium text-[var(--sw-gal-ink)]">@/components/stackwise</strong>. Click a
              card to open an interactive playground.
            </p>
          </header>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="sw-gal-search">
              <SearchIcon />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search forms, tables, pickers…"
                aria-label="Search components"
              />
            </label>
          </div>

          <div className="sw-gal-tabs mb-5" role="tablist" aria-label="Quick categories">
            {COMPONENT_LIBRARY_QUICK_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={hub === tab.id}
                data-active={hub === tab.id}
                className="sw-gal-tab"
                onClick={() => setHub(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="mb-4 text-xs text-[var(--sw-gal-mute)]">
            {hub !== "all" ? hubLabel(hub) : "All components"} ·{" "}
            <span className="tabular-nums text-[var(--sw-gal-ink)]">{filtered.length}</span> in repo
          </p>

          {showSpecialHub ? (
            <div className="rounded-lg border border-[var(--sw-gal-hair)] bg-[var(--sw-gal-tile)] p-5 text-sm text-[var(--sw-gal-mute)]">
              <ComponentLibraryHubEmpty hub={hub} />
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-x-3 gap-y-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((entry) => (
                <li key={entry.slug}>
                  <ComponentLibraryCard
                    title={entry.title}
                    description={entry.description}
                    preview={<StackwiseComponentThumbnail slug={entry.slug} />}
                    onOpen={() =>
                      setOpen({ slug: entry.slug, title: entry.title, description: entry.description })
                    }
                  />
                </li>
              ))}
            </ul>
          )}

          {!showSpecialHub && filtered.length === 0 ? (
            <div className="mt-6 rounded-lg border border-[var(--sw-gal-hair)] bg-[var(--sw-gal-tile)] p-5">
              <ComponentLibraryHubEmpty hub={hub} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" className="shrink-0 text-[var(--sw-gal-mute)]" aria-hidden>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="m17 17 4 4m-2-10a8 8 0 1 0-16 0 8 8 0 0 0 16 0"
      />
    </svg>
  );
}