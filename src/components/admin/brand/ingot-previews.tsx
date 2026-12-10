"use client";

import { AvatarGroup } from "@/components/ingot/avatar-group";
import { Badge } from "@/components/ingot/badge";
import { Button } from "@/components/ingot/button";
import { CapsuleBars } from "@/components/ingot/capsule-bars";
import { Checkbox } from "@/components/ingot/checkbox";
import { DataTable } from "@/components/ingot/data-table";
import { DeltaChip } from "@/components/ingot/delta-chip";
import { Dialog } from "@/components/ingot/dialog";
import { Donut } from "@/components/ingot/donut";
import { DropdownMenu } from "@/components/ingot/dropdown-menu";
import { EmptyState } from "@/components/ingot/empty-state";
import { HatchTrackList } from "@/components/ingot/hatch-track-list";
import { Icon } from "@/components/ingot/icons";
import { IconButton } from "@/components/ingot/icon-button";
import { Input } from "@/components/ingot/input";
import { KpiCard } from "@/components/ingot/kpi-card";
import { LineHighlight } from "@/components/ingot/line-highlight";
import { PillMeter } from "@/components/ingot/pill-meter";
import { RankedList } from "@/components/ingot/ranked-list";
import { SearchField } from "@/components/ingot/search-field";
import { SegmentedControl } from "@/components/ingot/segmented-control";
import { Select } from "@/components/ingot/select";
import { SidebarNav } from "@/components/ingot/sidebar-nav";
import { StackedBlocks } from "@/components/ingot/stacked-blocks";
import { Switch } from "@/components/ingot/switch";
import { Tabs } from "@/components/ingot/tabs";
import { Tooltip } from "@/components/ingot/tooltip";
import type { ReactNode } from "react";

export function IngotPreviewShell({
  children,
  className = "",
  wide,
  gallery,
}: {
  children: ReactNode;
  className?: string;
  wide?: boolean;
  gallery?: boolean;
}) {
  if (gallery) {
    return (
      <div
        data-system="loopo"
        className={`flex size-full items-center justify-center overflow-auto bg-fu-page ${className}`}
      >
        <div className={wide ? "w-full min-w-[min(100%,520px)]" : "w-full"}>{children}</div>
      </div>
    );
  }
  return (
    <div
      data-system="loopo"
      className={`overflow-auto rounded-fu-md bg-fu-page p-3 ${wide ? "min-w-[min(100%,520px)]" : "w-full"} ${className}`}
    >
      {children}
    </div>
  );
}

const WIDE_SLUGS = new Set([
  "capsule-bars",
  "stacked-blocks",
  "line-highlight",
  "donut",
  "pill-meter",
  "hatch-track-list",
  "data-table",
  "sidebar-nav",
  "ranked-list",
]);

export function IngotComponentPreview({ slug, gallery = false }: { slug: string; gallery?: boolean }) {
  const node = PREVIEW_NODES[slug];
  if (!node) {
    return (
      <IngotPreviewShell gallery={gallery} wide={WIDE_SLUGS.has(slug)}>
        <p className="text-xs text-fu-muted">Preview not wired for {slug}.</p>
      </IngotPreviewShell>
    );
  }
  if (!gallery) return node;

  return (
    <div className="size-full [&>div]:size-full [&>div]:min-h-0 [&>div]:rounded-none [&>div]:bg-fu-page [&>div]:p-2">
      {node}
    </div>
  );
}

const PREVIEW_NODES: Record<string, ReactNode> = {
  icons: (
    <IngotPreviewShell>
      <div className="flex flex-wrap gap-3 text-fu-ink">
        {(["chart-capsule", "search", "bell", "sliders", "folder"] as const).map((name) => (
          <Icon key={name} name={name} size={22} />
        ))}
      </div>
    </IngotPreviewShell>
  ),
  "chart-kit": (
    <IngotPreviewShell>
      <p className="text-xs text-fu-muted">Shared chart primitives — import from chart-kit.tsx with charts.</p>
    </IngotPreviewShell>
  ),
  button: (
    <IngotPreviewShell>
      <p className="mb-2 flex flex-wrap gap-2">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
      </p>
    </IngotPreviewShell>
  ),
  "icon-button": (
    <IngotPreviewShell>
      <IconButton icon="bell" label="Notifications" indicator />
    </IngotPreviewShell>
  ),
  badge: (
    <IngotPreviewShell>
      <p className="flex flex-wrap gap-2">
        <Badge tone="positive">Connected</Badge>
        <Badge tone="warning">Review</Badge>
        <Badge tone="negative">Failed</Badge>
      </p>
    </IngotPreviewShell>
  ),
  "delta-chip": (
    <IngotPreviewShell>
      <DeltaChip value={12.4} />
    </IngotPreviewShell>
  ),
  input: (
    <IngotPreviewShell className="max-w-xs">
      <Input label="Reference" defaultValue="INV-204" hint="Shown on the receipt" />
    </IngotPreviewShell>
  ),
  "search-field": (
    <IngotPreviewShell className="max-w-xs">
      <SearchField />
    </IngotPreviewShell>
  ),
  select: (
    <IngotPreviewShell className="max-w-xs">
      <Select
        ariaLabel="Cadence"
        defaultValue="monthly"
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "quarterly", label: "Quarterly" },
        ]}
      />
    </IngotPreviewShell>
  ),
  "segmented-control": (
    <IngotPreviewShell>
      <SegmentedControl options={["Daily", "Weekly", "Monthly"]} defaultValue="Weekly" />
    </IngotPreviewShell>
  ),
  tabs: (
    <IngotPreviewShell className="min-w-[280px]">
      <Tabs
        defaultValue="overview"
        items={[
          { value: "overview", label: "Overview", content: <p className="text-fu-muted">Overview content</p> },
          { value: "inbox", label: "Inbox", content: <p className="text-fu-muted">Inbox content</p> },
        ]}
      />
    </IngotPreviewShell>
  ),
  switch: (
    <IngotPreviewShell>
      <Switch label="Email digests" defaultChecked />
    </IngotPreviewShell>
  ),
  checkbox: (
    <IngotPreviewShell>
      <Checkbox label="Include archived" defaultChecked />
    </IngotPreviewShell>
  ),
  "avatar-group": (
    <IngotPreviewShell>
      <AvatarGroup names={["Amina", "Daniel", "Priya", "Marc", "Sofia"]} />
    </IngotPreviewShell>
  ),
  tooltip: (
    <IngotPreviewShell>
      <Tooltip content="Morning standup at 08:00">
        <Button variant="secondary" size="sm">
          Hover me
        </Button>
      </Tooltip>
    </IngotPreviewShell>
  ),
  "dropdown-menu": (
    <IngotPreviewShell>
      <DropdownMenu
        trigger={<Button variant="secondary">Actions</Button>}
        items={[
          { label: "Export CSV", icon: "download" },
          { label: "Archive", icon: "folder", danger: true },
        ]}
      />
    </IngotPreviewShell>
  ),
  dialog: (
    <IngotPreviewShell>
      <Dialog
        trigger={<Button variant="secondary">Open dialog</Button>}
        title="Archive thread?"
        description="You can still find it under previous chats."
        footer={
          <>
            <Button variant="ghost">Cancel</Button>
            <Button variant="primary">Archive</Button>
          </>
        }
      />
    </IngotPreviewShell>
  ),
  "capsule-bars": (
    <IngotPreviewShell wide>
      <CapsuleBars />
    </IngotPreviewShell>
  ),
  "stacked-blocks": (
    <IngotPreviewShell wide>
      <StackedBlocks />
    </IngotPreviewShell>
  ),
  "line-highlight": (
    <IngotPreviewShell wide>
      <LineHighlight />
    </IngotPreviewShell>
  ),
  donut: (
    <IngotPreviewShell>
      <Donut />
    </IngotPreviewShell>
  ),
  "pill-meter": (
    <IngotPreviewShell className="max-w-xs">
      <PillMeter value={72} />
    </IngotPreviewShell>
  ),
  "hatch-track-list": (
    <IngotPreviewShell className="max-w-sm">
      <HatchTrackList />
    </IngotPreviewShell>
  ),
  "kpi-card": (
    <IngotPreviewShell>
      <KpiCard label="Revenue" value="$48.2k" delta={12.4} />
    </IngotPreviewShell>
  ),
  "ranked-list": (
    <IngotPreviewShell className="max-w-sm">
      <RankedList />
    </IngotPreviewShell>
  ),
  "data-table": (
    <IngotPreviewShell wide>
      <DataTable />
    </IngotPreviewShell>
  ),
  "empty-state": (
    <IngotPreviewShell className="max-w-sm">
      <EmptyState
        title="No threads yet"
        description="Start from Home or pick a skill to draft with Marc."
        action={<Button variant="primary">Open Home</Button>}
      />
    </IngotPreviewShell>
  ),
  "sidebar-nav": (
    <IngotPreviewShell className="max-w-[220px]">
      <SidebarNav />
    </IngotPreviewShell>
  ),
};