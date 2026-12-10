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

function PlaygroundShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative z-0 mx-auto w-full overflow-visible rounded-md border border-[var(--admin-border)] bg-[var(--admin-canvas)] p-4 text-foreground sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

function ThumbnailShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-full items-center justify-center overflow-hidden bg-[var(--admin-surface)] p-2 opacity-90">
      <div className="pointer-events-none w-full scale-[0.92] transform-gpu">{children}</div>
    </div>
  );
}

export function StackwiseComponentPlayground({ slug }: { slug: string }) {
  switch (slug) {
    case "date-picker":
      return <DatePickerDemo />;
    case "time-picker":
      return <TimePickerDemo />;
    case "color-picker":
      return <ColorPickerDemo />;
    case "file-picker":
      return <FilePickerDemo />;
    case "select":
      return <SelectDemo />;
    case "multi-select":
      return <MultiSelectDemo />;
    case "calendar":
      return <CalendarDemo full />;
    case "admin-data-table":
      return <DataTableDemo />;
    case "admin-panel-pagination":
      return <PaginationDemo />;
    default:
      return <p className="text-sm text-muted">Playground not wired for {slug}.</p>;
  }
}

export function StackwiseComponentThumbnail({ slug }: { slug: string }) {
  return (
    <ThumbnailShell>
      <StackwiseComponentPlayground slug={slug} />
    </ThumbnailShell>
  );
}

function DatePickerDemo() {
  const [value, setValue] = useState("2026-12-11");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseDatePicker value={value} onChange={setValue} className="min-h-[19rem]" />
    </PlaygroundShell>
  );
}

function TimePickerDemo() {
  const [value, setValue] = useState("14:30");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseTimePicker value={value} onChange={setValue} className="min-h-[19rem]" />
    </PlaygroundShell>
  );
}

function ColorPickerDemo() {
  const [value, setValue] = useState("#6366f1");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseColorPicker value={value} onChange={setValue} />
    </PlaygroundShell>
  );
}

function FilePickerDemo() {
  return (
    <PlaygroundShell className="max-w-lg">
      <StackwiseFilePicker
        assets={[]}
        assetUrl={() => "#"}
        onUploadFiles={() => {}}
        onAddLink={() => {}}
        onRemove={() => {}}
      />
    </PlaygroundShell>
  );
}

function SelectDemo() {
  const [value, setValue] = useState<"eu" | "us" | "apac">("eu");
  return (
    <PlaygroundShell className="max-w-sm">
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
    </PlaygroundShell>
  );
}

function MultiSelectDemo() {
  const [values, setValues] = useState<string[]>(["crm"]);
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseMultiSelect
        aria-label="Tags"
        values={values}
        onChange={setValues}
        options={[
          { value: "crm", label: "CRM" },
          { value: "pay", label: "Payments" },
          { value: "social", label: "Social" },
        ]}
      />
    </PlaygroundShell>
  );
}

function CalendarDemo({ full }: { full?: boolean }) {
  const [cursor] = useState(() => startOfDay(new Date()));
  return (
    <PlaygroundShell className={full ? "w-full" : ""}>
      <StackwiseCalendar
        cursor={cursor}
        visual="studio"
        selectedIso={isoDateLocal(cursor)}
        minMonthRowHeight={full ? "6rem" : "3.5rem"}
        renderDayBody={({ today, dayNum }) => (
          <span className={today ? "font-medium text-accent" : "text-muted"}>{dayNum}</span>
        )}
        className={full ? "text-sm" : "max-h-[9rem] overflow-hidden text-xs"}
      />
    </PlaygroundShell>
  );
}

function DataTableDemo() {
  type Row = { id: string; name: string; status: string };
  const rows: Row[] = useMemo(
    () => [
      { id: "1", name: "Acme Corp", status: "Active" },
      { id: "2", name: "Northwind", status: "Review" },
      { id: "3", name: "Globex", status: "Active" },
      { id: "4", name: "Initech", status: "Paused" },
      { id: "5", name: "Umbrella", status: "Active" },
      { id: "6", name: "Wayne", status: "Review" },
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
    <PlaygroundShell className="w-full min-w-0 p-2 sm:p-3">
      <AdminDataTable
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.name} ${r.status}`}
        defaultOrderBy="name"
        pageSize={5}
        minWidth="min(100%, 100%)"
      />
    </PlaygroundShell>
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(2);
  return (
    <PlaygroundShell>
      <AdminPanelPagination
        currentPage={page}
        totalPages={6}
        totalItems={48}
        pageSize={8}
        onPageChange={setPage}
      />
    </PlaygroundShell>
  );
}