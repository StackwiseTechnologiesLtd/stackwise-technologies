"use client";

import { INGOT_COMPONENT_ENTRIES } from "@/lib/admin/ingot-component-index";
import { formatIngotPasteSource, ingotCliAddCommand } from "@/lib/admin/ingot-sources.shared";
import { ingotComponentHubCount } from "@/lib/admin/ingot-hub-count";
import { ingotEntryHub } from "@/lib/admin/component-library-hub-map";
import type { ComponentLibraryHub } from "@/lib/admin/component-library-nav";
import { hubLabel } from "@/lib/admin/component-library-nav";
import { SWDS_COMPONENT_ENTRIES, swdsComponentCount } from "@/lib/admin/swds-catalog";
import { formatSwdsPasteSource, swdsImportHint } from "@/lib/admin/swds-sources.shared";
import { ADMIN_PANEL } from "@/lib/ui/admin";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { ComponentLibraryHubEmpty, ComponentLibraryNav } from "./ComponentLibraryNav";
import { CopyReactButton } from "./CopyReactButton";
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
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside className="shrink-0 lg:sticky lg:top-0 lg:w-64 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
          <div className="flex gap-1 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-0.5">
            <button
              type="button"
              className={`flex-1 rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                isStackwise
                  ? "bg-[var(--admin-nav-active)] text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
              onClick={() => setLibrary("stackwise")}
            >
              Stackwise
            </button>
            <button
              type="button"
              className={`flex-1 rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                !isStackwise
                  ? "bg-[var(--admin-nav-active)] text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
              onClick={() => setLibrary("ingot")}
            >
              Ingot
            </button>
          </div>
          <div className="mt-3">
            <ComponentLibraryNav
              hub={hub}
              onHubChange={setHub}
              query={query}
              onQueryChange={setQuery}
              localTotal={localTotal}
              localCountForHub={localCountForHub}
            />
          </div>
          <p className="mt-5 border-t border-[var(--admin-border)] pt-4 text-[11px] leading-relaxed text-muted">
            Sidebar order matches{" "}
            <a href="https://ingotui.com/components" className="text-accent underline" target="_blank" rel="noopener noreferrer">
              ingotui.com
            </a>
            . Counts: <span className="text-foreground/80">in repo / reference library</span>.
          </p>
          <Link href="/admin/brand-guidelines" className="mt-3 inline-block text-xs text-accent underline underline-offset-2">
            Brand guidelines →
          </Link>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 border-b border-[var(--admin-border)] pb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Components</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              {hub !== "all" ? (
                <span className="text-foreground">{hubLabel(hub)}</span>
              ) : (
                "All components"
              )}{" "}
              —{" "}
              {isStackwise ? (
                <>
                  <strong className="font-medium text-foreground">SWDS</strong> owned source in{" "}
                  <code className="text-foreground/85">@/components/swds</code>.
                </>
              ) : (
                <>
                  <strong className="font-medium text-foreground">Loopo</strong> reference in{" "}
                  <code className="text-foreground/85">@/components/ingot</code>.
                </>
              )}
            </p>
          </header>

          {showSpecialHub ? (
            <ComponentLibraryHubEmpty hub={hub} isStackwise={isStackwise} />
          ) : isStackwise ? (
            <ComponentGrid
              entries={filteredSwds.map((e) => ({ ...e, hubLabel: hubLabel(e.hub) }))}
              sources={swdsSources}
              pathPrefix="components/swds"
              renderPreview={(slug) => <SwdsComponentPreview slug={slug} />}
              formatCode={(raw) => formatSwdsPasteSource(raw)}
              importHint={swdsImportHint}
              tierLabel="owned"
            />
          ) : (
            <ComponentGrid
              entries={filteredIngot.map((e) => ({
                ...e,
                hubLabel: hubLabel(ingotEntryHub(e.slug)),
              }))}
              sources={ingotSources}
              pathPrefix="components/ingot"
              renderPreview={(slug) => <IngotComponentPreview slug={slug} />}
              formatCode={(raw) => formatIngotPasteSource(raw)}
              importHint={(slug) => ingotCliAddCommand(slug)}
              tierLabel="tier"
              getTier={(e) => e.tier}
              getSystem={(e) => e.system}
              missingHint={(slug) => (
                <>
                  Not installed. Run <code className="text-foreground">{ingotCliAddCommand(slug)}</code>
                </>
              )}
            />
          )}

          {!showSpecialHub && filtered.length === 0 ? (
            <div className="mt-4">
              <ComponentLibraryHubEmpty hub={hub} isStackwise={isStackwise} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

type GridEntry = {
  slug: string;
  title: string;
  description: string;
  hubLabel: string;
  system: string;
  tier?: string;
};

function ComponentGrid({
  entries,
  sources,
  pathPrefix,
  renderPreview,
  formatCode,
  importHint,
  tierLabel,
  getTier,
  getSystem,
  missingHint,
}: {
  entries: GridEntry[];
  sources: Record<string, string>;
  pathPrefix: string;
  renderPreview: (slug: string) => ReactNode;
  formatCode: (raw: string) => string;
  importHint: (slug: string) => string;
  tierLabel: string;
  getTier?: (e: GridEntry) => string | undefined;
  getSystem?: (e: GridEntry) => string;
  missingHint?: (slug: string) => ReactNode;
}) {
  if (entries.length === 0) return null;

  return (
    <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {entries.map((entry) => {
        const raw = sources[entry.slug] ?? "";
        const code = raw ? formatCode(raw) : "";
        const missing = !raw;
        const meta =
          getTier && getSystem
            ? `${getSystem(entry)} · ${getTier(entry)}`
            : `${entry.system} · ${tierLabel}`;

        return (
          <li key={entry.slug}>
            <article className={`${ADMIN_PANEL} flex h-full flex-col`}>
              <div className="relative flex min-h-[200px] items-center justify-center overflow-hidden border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] p-3">
                {missing && missingHint ? (
                  <p className="px-4 text-center text-xs text-muted">{missingHint(entry.slug)}</p>
                ) : (
                  renderPreview(entry.slug)
                )}
                {!missing && code ? (
                  <div className="absolute right-2 top-2 flex gap-1">
                    <CopyReactButton code={code} compact />
                  </div>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-foreground">{entry.title}</h2>
                    <p className="mt-0.5 text-[11px] text-muted">{meta}</p>
                  </div>
                  <span className="shrink-0 max-w-[8rem] truncate rounded border border-[var(--admin-border)] px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {entry.hubLabel}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">{entry.description}</p>
                <p className="font-mono text-[10px] text-muted/80">
                  {pathPrefix}/{entry.slug}.tsx
                </p>
                {!missing && code ? (
                  <div className="mt-auto flex flex-col gap-2 pt-2">
                    <CopyReactButton code={code} />
                    <p className="font-mono text-[10px] text-muted">{importHint(entry.slug)}</p>
                  </div>
                ) : null}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}