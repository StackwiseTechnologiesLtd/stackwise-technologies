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
  SystemStatusCard,
} from "@/components/stackwise";
import { MetricKpiDemoGrid } from "@/lib/admin/metric-kpi-demo";
import { systemStatusDemoServices } from "@/lib/admin/system-status-demo";
import { ADMIN_INPUT } from "@/lib/ui/admin";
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

/** Static card art — not live components (playground opens on click). */
export function StackwiseComponentThumbnail({ slug }: { slug: string }) {
  return (
    <div
      className="flex size-full items-center justify-center overflow-hidden bg-[var(--admin-canvas)] p-3"
      aria-hidden
    >
      <div className="w-full max-w-[13rem] scale-100">{thumbnailForSlug(slug)}</div>
    </div>
  );
}

function thumbnailForSlug(slug: string): ReactNode {
  const field = `${ADMIN_INPUT} flex items-center gap-2 text-left text-xs text-foreground`;
  switch (slug) {
    case "date-picker":
      return (
        <div className={field}>
          <CalendarIcon />
          <span>Fri, Dec 11, 2026</span>
        </div>
      );
    case "time-picker":
      return (
        <div className={field}>
          <ClockIcon />
          <span>2:30 PM</span>
        </div>
      );
    case "color-picker":
      return (
        <div className="flex items-center gap-2">
          <span className="size-8 shrink-0 rounded-md border border-[var(--admin-border)] bg-[#6366f1]" />
          <div className={field}>
            <span className="font-mono text-[11px]">#6366F1</span>
          </div>
        </div>
      );
    case "file-picker":
      return (
        <div className="rounded-lg border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-5 text-center text-[10px] leading-snug text-muted">
          Drop files or browse
        </div>
      );
    case "select":
      return (
        <div className={`${field} justify-between`}>
          <span>Europe</span>
          <ChevronIcon />
        </div>
      );
    case "multi-select":
      return (
        <div className={`${field} min-h-9 flex-wrap gap-1 py-1.5`}>
          <span className="rounded-md bg-[var(--admin-nav-active)] px-1.5 py-0.5 text-[10px]">CRM</span>
          <span className="rounded-md bg-[var(--admin-nav-active)] px-1.5 py-0.5 text-[10px]">+2</span>
        </div>
      );
    case "calendar":
      return <MiniCalendarArt />;
    case "admin-data-table":
      return <MiniTableArt />;
    case "admin-panel-pagination":
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
          <span className="tabular-nums">1–4 of 6</span>
          <span className="flex gap-0.5">
            <span className="grid size-6 place-items-center rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] text-foreground">
              1
            </span>
            <span className="grid size-6 place-items-center rounded border border-[var(--admin-border)] text-muted">2</span>
          </span>
        </div>
      );
    case "system-status-card":
      return <MiniSystemStatusArt />;
    case "metric-kpi-cards":
      return <MiniMetricKpiArt />;
    default:
      return <div className="text-center text-[10px] text-muted">Preview</div>;
  }
}

function MiniCalendarArt() {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-2 text-[9px]">
      <div className="mb-1.5 text-center text-[10px] font-medium text-foreground">December 2026</div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-muted">
        {days.map((d, i) => (
          <span key={i} className="py-0.5 font-medium">
            {d}
          </span>
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className={`grid aspect-square place-items-center rounded ${i === 10 ? "bg-accent text-white font-medium" : ""}`}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

function MiniMetricKpiArt() {
  const track = "color-mix(in srgb, var(--admin-border) 55%, var(--admin-canvas))";
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-2 shadow-[var(--admin-panel-inset)]">
      <div className="flex items-center gap-1">
        <span className="grid size-3 shrink-0 place-items-center rounded-sm bg-[var(--admin-surface-hover)]" aria-hidden>
          <span className="h-1.5 w-2 rounded-sm bg-muted/50" />
        </span>
        <p className="text-[8px] font-medium text-muted">Total revenue</p>
      </div>
      <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">$48,290</p>
      <div className="mt-1.5 overflow-hidden rounded bg-[var(--admin-canvas)] px-1 py-0.5">
        <div className="flex h-2 min-w-0 gap-px">
          {Array.from({ length: 18 }, (_, i) => (
            <span
              key={i}
              className="min-w-0 flex-1 rounded-full"
              style={{ backgroundColor: i < 6 ? "#ef5f52" : track }}
            />
          ))}
        </div>
      </div>
      <p className="mt-1 text-[7px] font-medium text-emerald-600">+18.4%</p>
    </div>
  );
}

function MiniSystemStatusArt() {
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-2 text-[8px] shadow-[var(--admin-panel-inset)]">
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold text-foreground">System status</span>
        <span className="rounded-md bg-emerald-500/15 px-1 py-px text-[7px] text-emerald-700">OK</span>
      </div>
      <div className="mt-2 space-y-1.5">
        {["Bank", "Pay", "Reports"].map((label, row) => (
          <div key={label}>
            <span className="text-muted">{label}</span>
            <div className="mt-0.5 flex h-4 gap-px">
              {Array.from({ length: 24 }, (_, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-full bg-emerald-500"
                  style={{
                    backgroundColor:
                      row === 0 && i === 18 ? "#f97316" : row === 2 && i === 10 ? "#eab308" : "#22c55e",
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniTableArt() {
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[9px]">
      <div className="grid grid-cols-2 gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] px-2 py-1 font-medium uppercase tracking-wide text-muted">
        <span>Client</span>
        <span>Status</span>
      </div>
      {[
        ["Acme", "Active"],
        ["Globex", "Active"],
        ["Northwind", "Review"],
      ].map(([a, b]) => (
        <div key={a} className="grid grid-cols-2 gap-2 border-b border-[var(--admin-border)] px-2 py-1 last:border-0">
          <span className="text-foreground">{a}</span>
          <span className="text-muted">{b}</span>
        </div>
      ))}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0 opacity-60" aria-hidden>
      <rect x="3" y="4" width="14" height="13" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M3 7.5h14M7 2.5v3M13 2.5v3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0 opacity-60" aria-hidden>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M10 6v4l2.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 opacity-50" aria-hidden>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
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
      return <CalendarDemo />;
    case "admin-data-table":
      return <DataTableDemo />;
    case "admin-panel-pagination":
      return <PaginationDemo />;
    case "system-status-card":
      return <SystemStatusDemo />;
    case "metric-kpi-cards":
      return <MetricKpiDemo />;
    default:
      return <p className="text-sm text-muted">Playground not wired for {slug}.</p>;
  }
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

function CalendarDemo() {
  const [cursor] = useState(() => startOfDay(new Date()));
  return (
    <PlaygroundShell className="w-full">
      <StackwiseCalendar
        cursor={cursor}
        visual="studio"
        selectedIso={isoDateLocal(cursor)}
        minMonthRowHeight="6rem"
        renderDayBody={({ today, dayNum }) => (
          <span className={today ? "font-medium text-accent" : "text-muted"}>{dayNum}</span>
        )}
        className="text-sm"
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

function SystemStatusDemo() {
  return (
    <div className="w-full max-w-2xl">
      <SystemStatusCard services={systemStatusDemoServices()} />
    </div>
  );
}

function MetricKpiDemo() {
  return (
    <div className="w-full">
      <MetricKpiDemoGrid />
    </div>
  );
}