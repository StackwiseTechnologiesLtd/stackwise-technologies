"use client";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/AdminDataTable";
import { AdminPanelPagination } from "@/components/admin/AdminPanelPagination";
import {
  StackwiseCalendar,
  StackwiseColorPicker,
  StackwiseDatePicker,
  StackwiseFilePicker,
  StackwiseMultiSelect,
  StackwiseSelect,
  StackwiseTimePicker,
} from "@/components/stackwise";
import { isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { useMemo, useState, type ReactNode } from "react";

function StackwisePreviewShell({
  children,
  gallery,
  className = "",
}: {
  children: ReactNode;
  gallery?: boolean;
  className?: string;
}) {
  return (
    <div
      className={
        gallery
          ? `flex size-full items-center justify-center overflow-auto bg-[var(--admin-surface)] p-2 text-foreground ${className}`
          : `overflow-auto rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-foreground ${className}`
      }
    >
      {children}
    </div>
  );
}

const WIDE_SLUGS = new Set(["calendar", "admin-data-table"]);

function DataTableDemo() {
  type Row = { id: string; name: string; status: string };
  const rows: Row[] = useMemo(
    () => [
      { id: "1", name: "Acme Corp", status: "Active" },
      { id: "2", name: "Northwind", status: "Review" },
      { id: "3", name: "Globex", status: "Active" },
      { id: "4", name: "Initech", status: "Paused" },
    ],
    [],
  );
  const columns: AdminTableColumn<Row>[] = useMemo(
    () => [
      { id: "name", label: "Client", sortValue: (r) => r.name, render: (r) => r.name },
      { id: "status", label: "Status", sortValue: (r) => r.status, render: (r) => r.status },
    ],
    [],
  );
  return (
    <AdminDataTable
      rows={rows}
      columns={columns}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.name} ${r.status}`}
      defaultOrderBy="name"
      pageSize={4}
      dense
      minWidth="min(100%, 20rem)"
    />
  );
}

function CalendarDemo() {
  const [cursor] = useState(() => startOfDay(new Date()));
  return (
    <StackwiseCalendar
      cursor={cursor}
      visual="studio"
      selectedIso={isoDateLocal(cursor)}
      minMonthRowHeight="4.5rem"
      renderDayBody={({ today, dayNum }) => (
        <span className={today ? "font-medium text-accent" : "text-muted"}>{dayNum}</span>
      )}
      className="max-h-[12rem] overflow-hidden text-xs"
    />
  );
}

function SelectDemo() {
  const [value, setValue] = useState<"eu" | "us" | "apac">("eu");
  return (
    <StackwiseSelect
      aria-label="Region"
      value={value}
      onChange={setValue}
      options={[
        { value: "eu", label: "Europe" },
        { value: "us", label: "Americas" },
        { value: "apac", label: "Asia Pacific" },
      ]}
    />
  );
}

function MultiSelectDemo() {
  const [value, setValue] = useState<string[]>(["crm"]);
  return (
    <StackwiseMultiSelect
      aria-label="Tags"
      values={value}
      onChange={setValue}
      options={[
        { value: "crm", label: "CRM" },
        { value: "pay", label: "Payments" },
        { value: "social", label: "Social" },
      ]}
    />
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(2);
  return (
    <AdminPanelPagination
      currentPage={page}
      totalPages={6}
      totalItems={48}
      pageSize={8}
      onPageChange={setPage}
    />
  );
}

const PREVIEW_NODES: Record<string, ReactNode> = {
  "date-picker": (
    <StackwisePreviewShell className="max-w-xs">
      <StackwiseDatePicker value="2026-12-11" onChange={() => {}} />
    </StackwisePreviewShell>
  ),
  "time-picker": (
    <StackwisePreviewShell className="max-w-xs">
      <StackwiseTimePicker value="14:30" onChange={() => {}} />
    </StackwisePreviewShell>
  ),
  "color-picker": (
    <StackwisePreviewShell className="max-w-xs">
      <StackwiseColorPicker value="#6366f1" onChange={() => {}} />
    </StackwisePreviewShell>
  ),
  "file-picker": (
    <StackwisePreviewShell className="max-w-sm">
      <StackwiseFilePicker
        assets={[]}
        assetUrl={() => "#"}
        onUploadFiles={() => {}}
        onAddLink={() => {}}
        onRemove={() => {}}
      />
    </StackwisePreviewShell>
  ),
  select: (
    <StackwisePreviewShell className="max-w-xs">
      <SelectDemo />
    </StackwisePreviewShell>
  ),
  "multi-select": (
    <StackwisePreviewShell className="max-w-xs">
      <MultiSelectDemo />
    </StackwisePreviewShell>
  ),
  calendar: (
    <StackwisePreviewShell className="w-full min-w-0">
      <CalendarDemo />
    </StackwisePreviewShell>
  ),
  "admin-data-table": (
    <StackwisePreviewShell className="w-full min-w-0">
      <DataTableDemo />
    </StackwisePreviewShell>
  ),
  "admin-panel-pagination": (
    <StackwisePreviewShell>
      <PaginationDemo />
    </StackwisePreviewShell>
  ),
};

export function StackwiseComponentPreview({ slug, gallery = false }: { slug: string; gallery?: boolean }) {
  const node = PREVIEW_NODES[slug];
  if (!node) {
    return (
      <StackwisePreviewShell gallery={gallery} className={WIDE_SLUGS.has(slug) ? "w-full min-w-0" : ""}>
        <p className="text-xs text-muted">Preview not wired for {slug}.</p>
      </StackwisePreviewShell>
    );
  }
  if (!gallery) return node;

  return <div className="size-full [&>div]:size-full [&>div]:min-h-0 [&>div]:rounded-none">{node}</div>;
}