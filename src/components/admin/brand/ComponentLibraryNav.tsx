"use client";

import {
  COMPONENT_LIBRARY_HUBS,
  COMPONENT_LIBRARY_SECONDARY,
  type ComponentLibraryHub,
  hubLabel,
} from "@/lib/admin/component-library-nav";

function NavRow({
  active,
  label,
  localCount,
  badge,
  onClick,
}: {
  active: boolean;
  label: string;
  localCount: number;
  badge?: "new";
  onClick: () => void;
}) {
  return (
    <button type="button" data-active={active} className="sw-gal-nav-btn" onClick={onClick}>
      <span className="min-w-0 flex-1 truncate text-left">
        {label}
        {badge === "new" ? (
          <span className="ml-1.5 text-[10px] font-medium text-accent">new</span>
        ) : null}
      </span>
      <span
        className={`shrink-0 tabular-nums text-xs ${localCount > 0 ? "text-foreground" : "text-muted/50"}`}
      >
        {localCount}
      </span>
    </button>
  );
}

export function ComponentLibraryNav({
  hub,
  onHubChange,
  localTotal,
  localCountForHub,
}: {
  hub: ComponentLibraryHub;
  onHubChange: (hub: ComponentLibraryHub) => void;
  localTotal: number;
  localCountForHub: (hub: ComponentLibraryHub) => number;
}) {
  return (
    <>
      <p className="text-xs text-muted">
        <span className="font-medium text-foreground">Components</span>{" "}
        <span className="tabular-nums text-foreground">{localTotal}</span>
      </p>
      <nav className="mt-3 space-y-0.5" aria-label="Component hubs">
        <p className="mb-1 px-2.5 text-[10px] font-medium uppercase tracking-wide text-muted">Components</p>
        {COMPONENT_LIBRARY_HUBS.map((item) => (
          <NavRow
            key={item.id}
            active={hub === item.id}
            label={item.label}
            localCount={localCountForHub(item.id)}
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
            badge={item.badge}
            onClick={() => onHubChange(item.id)}
          />
        ))}
      </nav>
    </>
  );
}

export function ComponentLibraryHubEmpty({ hub }: { hub: ComponentLibraryHub }) {
  if (hub === "design-systems") {
    return (
      <p className="text-sm text-muted">
        Stackwise admin uses <code className="text-foreground/85">--admin-*</code> tokens and{" "}
        <code className="text-foreground/85">AdminShell</code> — see the brand guidelines and admin UI style guide.
      </p>
    );
  }

  if (hub === "templates") {
    return (
      <p className="text-sm text-muted">
        Page templates are assembled from Stackwise components in-repo. Add entries to the catalog as you ship reusable
        layouts.
      </p>
    );
  }

  const label = hubLabel(hub);
  return (
    <p className="text-sm text-muted">
      No <strong className="font-medium text-foreground">{label}</strong> in the catalog yet. Add under{" "}
      <code className="text-foreground/85">src/components/stackwise/</code> and register in{" "}
      <code className="text-foreground/85">stackwise-component-catalog.ts</code>.
    </p>
  );
}