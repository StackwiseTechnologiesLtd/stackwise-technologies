"use client";

import {
  COMPONENT_LIBRARY_HUBS,
  COMPONENT_LIBRARY_REFERENCE_TOTAL,
  COMPONENT_LIBRARY_SECONDARY,
  INGOT_DESIGN_SYSTEMS,
  type ComponentLibraryHub,
  hubLabel,
} from "@/lib/admin/component-library-nav";
import { ADMIN_INPUT } from "@/lib/ui/admin";

function NavRow({
  active,
  label,
  localCount,
  referenceCount,
  badge,
  onClick,
}: {
  active: boolean;
  label: string;
  localCount: number;
  referenceCount: number;
  badge?: "new";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
        active
          ? "bg-[var(--admin-nav-active)] text-foreground"
          : "text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
      }`}
      onClick={onClick}
    >
      <span className="min-w-0 flex-1 truncate">
        {label}
        {badge === "new" ? (
          <span className="ml-1.5 text-[10px] font-medium text-accent">new</span>
        ) : null}
      </span>
      <span className="flex shrink-0 items-baseline gap-1 tabular-nums text-xs">
        <span className={localCount > 0 ? "text-foreground" : "text-muted/50"}>{localCount}</span>
        <span className="text-[10px] text-muted/40">/</span>
        <span className="text-muted/70">{referenceCount.toLocaleString()}</span>
      </span>
    </button>
  );
}

export function ComponentLibraryNav({
  hub,
  onHubChange,
  query,
  onQueryChange,
  localTotal,
  localCountForHub,
}: {
  hub: ComponentLibraryHub;
  onHubChange: (hub: ComponentLibraryHub) => void;
  query: string;
  onQueryChange: (q: string) => void;
  localTotal: number;
  localCountForHub: (hub: ComponentLibraryHub) => number;
}) {
  return (
    <>
      <p className="text-xs text-muted">
        <span className="font-medium text-foreground">Components</span>{" "}
        <span className="tabular-nums">
          <span className="text-foreground">{localTotal}</span>
          <span className="text-muted/60"> / {COMPONENT_LIBRARY_REFERENCE_TOTAL.toLocaleString()}</span>
        </span>
      </p>
      <input
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search components"
        aria-label="Search components"
        className={`${ADMIN_INPUT} mt-2`}
      />
      <nav className="mt-4 space-y-0.5" aria-label="Component hubs">
        <p className="mb-1 px-2.5 text-[10px] font-medium uppercase tracking-wide text-muted">Components</p>
        {COMPONENT_LIBRARY_HUBS.map((item) => (
          <NavRow
            key={item.id}
            active={hub === item.id}
            label={item.label}
            localCount={localCountForHub(item.id)}
            referenceCount={item.referenceCount}
            onClick={() => onHubChange(item.id)}
          />
        ))}
      </nav>
      <nav className="mt-5 space-y-0.5" aria-label="Library sections">
        {COMPONENT_LIBRARY_SECONDARY.map((item) => (
          <NavRow
            key={item.id}
            active={hub === item.id}
            label={item.label}
            localCount={localCountForHub(item.id)}
            referenceCount={item.referenceCount}
            badge={item.badge}
            onClick={() => onHubChange(item.id)}
          />
        ))}
      </nav>
    </>
  );
}

export function ComponentLibraryHubEmpty({
  hub,
  isStackwise,
}: {
  hub: ComponentLibraryHub;
  isStackwise: boolean;
}) {
  if (hub === "design-systems") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted">
          Eleven dashboard design systems on{" "}
          <a href="https://ingotui.com/systems" className="text-accent underline" target="_blank" rel="noopener noreferrer">
            ingotui.com
          </a>
          . SWDS rebuilds blocks in-repo; map each hub to that system&apos;s visual accent as we add components.
        </p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {INGOT_DESIGN_SYSTEMS.map((sys) => (
            <li key={sys.slug}>
              <a
                href={`https://ingotui.com/systems/${sys.slug}`}
                className="block rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2.5 text-sm text-foreground hover:bg-[var(--admin-surface-hover)]"
                target="_blank"
                rel="noopener noreferrer"
              >
                {sys.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (hub === "templates") {
    return (
      <p className="text-sm text-muted">
        Free page templates live on{" "}
        <a href="https://ingotui.com/templates" className="text-accent underline" target="_blank" rel="noopener noreferrer">
          ingotui.com/templates
        </a>
        . We have not vendored templates yet; use SWDS blocks to assemble pages in-repo.
      </p>
    );
  }

  const label = hubLabel(hub);
  return (
    <p className="text-sm text-muted">
      No <strong className="font-medium text-foreground">{label}</strong> in{" "}
      {isStackwise ? "SWDS" : "Loopo"} yet. Counts in the sidebar are{" "}
      <span className="text-foreground/80">local / ingotui.com reference</span>. Rebuild the next component for this hub in{" "}
      <code className="text-foreground/85">src/components/swds/</code> or pull from Ingot.
    </p>
  );
}