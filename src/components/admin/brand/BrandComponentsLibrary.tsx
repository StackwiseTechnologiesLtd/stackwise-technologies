"use client";

import {
  INGOT_COMPONENT_CATEGORIES,
  INGOT_COMPONENT_ENTRIES,
  ingotComponentCount,
  type IngotComponentCategory,
} from "@/lib/admin/ingot-component-index";
import { formatIngotPasteSource, ingotCliAddCommand } from "@/lib/admin/ingot-sources.shared";
import {
  SWDS_COMPONENT_CATEGORIES,
  SWDS_COMPONENT_ENTRIES,
  swdsComponentCount,
  type SwdsComponentCategory,
} from "@/lib/admin/swds-catalog";
import { formatSwdsPasteSource, swdsImportHint } from "@/lib/admin/swds-sources.shared";
import { ADMIN_INPUT, ADMIN_PANEL } from "@/lib/ui/admin";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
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
  const [ingotCategory, setIngotCategory] = useState<IngotComponentCategory>("all");
  const [swdsCategory, setSwdsCategory] = useState<SwdsComponentCategory>("all");
  const [query, setQuery] = useState("");

  const isStackwise = library === "stackwise";
  const total = isStackwise ? SWDS_COMPONENT_ENTRIES.length : INGOT_COMPONENT_ENTRIES.length;

  const filteredSwds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SWDS_COMPONENT_ENTRIES.filter((entry) => {
      if (swdsCategory !== "all" && entry.category !== swdsCategory) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.slug.toLowerCase().includes(q)
      );
    });
  }, [query, swdsCategory]);

  const filteredIngot = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INGOT_COMPONENT_ENTRIES.filter((entry) => {
      if (ingotCategory !== "all" && entry.category !== ingotCategory) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.slug.toLowerCase().includes(q)
      );
    });
  }, [query, ingotCategory]);

  const categories = isStackwise ? SWDS_COMPONENT_CATEGORIES : INGOT_COMPONENT_CATEGORIES;
  const activeCategory = isStackwise ? swdsCategory : ingotCategory;
  const setCategory = (id: string) => {
    if (isStackwise) setSwdsCategory(id as SwdsComponentCategory);
    else setIngotCategory(id as IngotComponentCategory);
  };
  const countFor = (id: string) =>
    isStackwise ? swdsComponentCount(id as SwdsComponentCategory) : ingotComponentCount(id as IngotComponentCategory);

  return (
    <div className="pb-16">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside className="shrink-0 lg:sticky lg:top-0 lg:w-56 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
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
          <p className="mt-3 text-xs text-muted">
            Search <span className="tabular-nums text-foreground">{total}</span>{" "}
            {isStackwise ? "SWDS" : "Loopo"} items
          </p>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search components"
            aria-label="Search components"
            className={`${ADMIN_INPUT} mt-2`}
          />
          <nav className="mt-5 space-y-0.5" aria-label="Categories">
            {categories.map((item) => {
              if (item.id !== "all" && countFor(item.id) === 0) return null;
              const active = activeCategory === item.id;
              const count = countFor(item.id);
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
            {isStackwise ? (
              <>
                Owned library: <code className="text-foreground/80">src/components/swds/</code>. See{" "}
                <code className="text-foreground/80">docs/engineering/SWDS.md</code>. Visual language matches Loopo /
                Auton; implementation is Stackwise code.
              </>
            ) : (
              <>
                Reference: <code className="text-foreground/80">src/components/ingot/</code>.{" "}
                <code className="text-foreground/80">npm run ingot:pull</code> for free Loopo. Pro: MCP or copy on{" "}
                <a href="https://ingotui.com/components" className="text-accent underline" target="_blank" rel="noopener noreferrer">
                  ingotui.com
                </a>
                .
              </>
            )}
          </p>
          <Link href="/admin/brand-guidelines" className="mt-3 inline-block text-xs text-accent underline underline-offset-2">
            Brand guidelines →
          </Link>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 border-b border-[var(--admin-border)] pb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Components</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              {isStackwise ? (
                <>
                  <strong className="font-medium text-foreground">Stackwise Dashboard System (SWDS)</strong> — charts and
                  blocks we own and ship to clients. Use <strong className="font-medium text-foreground">Copy React</strong>{" "}
                  for source under <code className="text-foreground/85">@/components/swds</code>.
                </>
              ) : (
                <>
                  <a href="https://ingotui.com/components" className="text-accent underline underline-offset-2" target="_blank" rel="noopener noreferrer">
                    Ingot UI
                  </a>{" "}
                  Loopo reference — vendored MIT components. Copy React pulls files from{" "}
                  <code className="text-foreground/85">@/components/ingot</code>.
                </>
              )}
            </p>
          </header>

          {isStackwise ? (
            <ComponentGrid
              entries={filteredSwds}
              sources={swdsSources}
              pathPrefix="components/swds"
              renderPreview={(slug) => <SwdsComponentPreview slug={slug} />}
              formatCode={(raw) => formatSwdsPasteSource(raw)}
              importHint={swdsImportHint}
              tierLabel="owned"
            />
          ) : (
            <ComponentGrid
              entries={filteredIngot}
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
        </div>
      </div>
    </div>
  );
}

type GridEntry = {
  slug: string;
  title: string;
  description: string;
  category: string;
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
  if (entries.length === 0) {
    return <p className="text-sm text-muted">No component matches that filter.</p>;
  }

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
                  <span className="shrink-0 rounded border border-[var(--admin-border)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                    {entry.category}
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