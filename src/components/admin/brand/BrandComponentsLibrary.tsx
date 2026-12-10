"use client";

import "@/styles/admin/component-library-gallery.css";

import { INGOT_COMPONENT_ENTRIES } from "@/lib/admin/ingot-component-index";
import { formatIngotPasteSource, ingotCliAddCommand } from "@/lib/admin/ingot-sources.shared";
import { ingotComponentHubCount } from "@/lib/admin/ingot-hub-count";
import { ingotEntryHub } from "@/lib/admin/component-library-hub-map";
import {
  COMPONENT_LIBRARY_QUICK_TABS,
  COMPONENT_LIBRARY_REFERENCE_TOTAL,
  type ComponentLibraryHub,
  hubLabel,
} from "@/lib/admin/component-library-nav";
import { SWDS_COMPONENT_ENTRIES, swdsComponentCount } from "@/lib/admin/swds-catalog";
import { bundleSwdsPasteSource } from "@/lib/admin/swds-sources.shared";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ComponentLibraryCard } from "./ComponentLibraryCard";
import { ComponentLibraryHubEmpty, ComponentLibraryNav } from "./ComponentLibraryNav";
import { IngotComponentPreview } from "./ingot-previews";
import { SwdsComponentPreview } from "./swds-previews";

type Library = "stackwise" | "ingot";

export function BrandComponentsLibrary({
  ingotSources,
  swdsSources,
}: {
  ingotSources: Record<string, string>;
  swdsSources: Record<string, string>;
}) {
  const [library, setLibrary] = useState<Library>("stackwise");
  const [hub, setHub] = useState<ComponentLibraryHub>("all");
  const [query, setQuery] = useState("");

  const isStackwise = library === "stackwise";

  const localCountForHub = (id: ComponentLibraryHub) =>
    isStackwise ? swdsComponentCount(id) : ingotComponentHubCount(id);

  const localTotal = isStackwise ? SWDS_COMPONENT_ENTRIES.length : INGOT_COMPONENT_ENTRIES.length;

  const filteredSwds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SWDS_COMPONENT_ENTRIES.filter((entry) => {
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

  const filteredIngot = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INGOT_COMPONENT_ENTRIES.filter((entry) => {
      if (hub !== "all" && hub !== "design-systems" && hub !== "templates") {
        if (ingotEntryHub(entry.slug) !== hub) return false;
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
  const filtered = isStackwise ? filteredSwds : filteredIngot;

  return (
    <div className="pb-16">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="sw-gal-sidebar shrink-0 lg:sticky lg:top-0 lg:w-[232px] lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
          <div className="mb-3 flex gap-1 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-0.5 text-xs">
            <button
              type="button"
              className={`flex-1 rounded px-2 py-1.5 font-medium transition-colors ${
                isStackwise ? "bg-[var(--admin-nav-active)] text-foreground" : "text-muted hover:text-foreground"
              }`}
              onClick={() => setLibrary("stackwise")}
            >
              Stackwise
            </button>
            <button
              type="button"
              className={`flex-1 rounded px-2 py-1.5 font-medium transition-colors ${
                !isStackwise ? "bg-[var(--admin-nav-active)] text-foreground" : "text-muted hover:text-foreground"
              }`}
              onClick={() => setLibrary("ingot")}
            >
              Ingot ref
            </button>
          </div>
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
              Dashboard components that look finished — live React demos, copyable source, built as{" "}
              <strong className="font-medium text-[var(--sw-gal-ink)]">Stackwise SWDS</strong> in your repo.
            </p>
          </header>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="sw-gal-search">
              <SearchIcon />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search, or pick: charts, KPIs, tables"
                aria-label="Search components"
              />
              <kbd className="hidden rounded border border-[var(--sw-gal-hair)] px-1 font-sans text-[10px] text-[var(--sw-gal-mute)] sm:inline">
                /
              </kbd>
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
            <span className="text-[var(--sw-gal-mute)]">
              {" "}
              / {COMPONENT_LIBRARY_REFERENCE_TOTAL.toLocaleString()} on ingotui.com
            </span>
          </p>

          {showSpecialHub ? (
            <div className="rounded-lg border border-[var(--sw-gal-hair)] bg-[var(--sw-gal-tile)] p-5 text-sm text-[var(--sw-gal-mute)]">
              <ComponentLibraryHubEmpty hub={hub} isStackwise={isStackwise} />
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-x-3 gap-y-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {isStackwise
                ? filteredSwds.map((entry) => {
                    const raw = swdsSources[entry.slug] ?? "";
                    const code = raw ? bundleSwdsPasteSource(entry.slug, swdsSources) : undefined;
                    return (
                      <li key={entry.slug}>
                        <ComponentLibraryCard
                          title={entry.title}
                          system={entry.system}
                          tier="stackwise"
                          copyCode={code}
                          preview={<SwdsComponentPreview slug={entry.slug} gallery />}
                          missing={!raw}
                          missingMessage="Source missing"
                        />
                      </li>
                    );
                  })
                : filteredIngot.map((entry) => {
                    const raw = ingotSources[entry.slug] ?? "";
                    const code = raw ? formatIngotPasteSource(raw) : undefined;
                    return (
                      <li key={entry.slug}>
                        <ComponentLibraryCard
                          title={entry.title}
                          system={entry.system}
                          tier={entry.tier}
                          copyCode={code}
                          preview={<IngotComponentPreview slug={entry.slug} gallery />}
                          missing={!raw}
                          missingMessage={
                            <>
                              Run <code className="text-fu-ink">{ingotCliAddCommand(entry.slug)}</code>
                            </>
                          }
                        />
                      </li>
                    );
                  })}
            </ul>
          )}

          {!showSpecialHub && filtered.length === 0 ? (
            <div className="mt-6 rounded-lg border border-[var(--sw-gal-hair)] bg-[var(--sw-gal-tile)] p-5">
              <ComponentLibraryHubEmpty hub={hub} isStackwise={isStackwise} />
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