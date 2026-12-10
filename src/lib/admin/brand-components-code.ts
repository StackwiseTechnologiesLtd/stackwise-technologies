/** Copy-paste React snippets for `/admin/brand/components` (Tailwind + admin tokens). */
export const BRAND_COMPONENT_REACT_CODE: Record<string, string> = {
  "kpi-grid": `import { ADMIN_PANEL } from "@/lib/ui/admin";

export function AdminKpiCard({
  label,
  value,
  hint,
  hintWarn,
}: {
  label: string;
  value: string | number;
  hint: string;
  hintWarn?: boolean;
}) {
  return (
    <div className={\`\${ADMIN_PANEL} p-4 transition-colors hover:bg-[var(--admin-surface-hover)]\`}>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-foreground">{value}</p>
      <p className={\`mt-1 text-xs \${hintWarn ? "text-[var(--admin-warn)]" : "text-muted"}\`}>{hint}</p>
    </div>
  );
}`,

  "metric-delta": `export function MetricWithSparkline({
  label,
  value,
  delta,
  bars,
}: {
  label: string;
  value: string;
  delta: string;
  bars: number[];
}) {
  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[var(--admin-panel-inset)]">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs text-muted">{label}</p>
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">{delta}</span>
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <div className="mt-3 flex h-10 items-end gap-1">
        {bars.map((h, i) => (
          <span key={i} className="min-w-0 flex-1 rounded-sm bg-accent/80" style={{ height: \`\${h}%\` }} />
        ))}
      </div>
    </div>
  );
}`,

  "bar-chart-grouped": `const SERIES = [
  { label: "Mon", a: 40, b: 28 },
  { label: "Tue", a: 52, b: 35 },
  { label: "Wed", a: 48, b: 44 },
];

export function GroupedBarChart() {
  return (
    <div className="w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs font-medium text-muted">Event volume</p>
      <div className="mt-4 flex h-28 items-end justify-between gap-2">
        {SERIES.map((row) => (
          <div key={row.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              <span className="w-2 rounded-sm bg-accent/90" style={{ height: \`\${row.a}%\` }} />
              <span className="w-2 rounded-sm bg-accent/40" style={{ height: \`\${row.b}%\` }} />
            </div>
            <span className="text-[10px] text-muted">{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}`,

  "bar-chart-stacked": `const STACKED = [
  { label: "W1", parts: [30, 22, 18] },
  { label: "W2", parts: [24, 28, 20] },
  { label: "W3", parts: [18, 32, 26] },
];
const STACK_COLORS = ["bg-accent", "bg-accent/60", "bg-accent/30"];

export function StackedBarChart() {
  return (
    <div className="w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs font-medium text-muted">Revenue by channel</p>
      <div className="mt-4 flex h-32 items-end justify-between gap-3">
        {STACKED.map((row) => (
          <div key={row.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-5 flex-col-reverse overflow-hidden rounded-sm">
              {row.parts.map((h, i) => (
                <span key={i} className={\`\${STACK_COLORS[i]} w-full\`} style={{ height: \`\${h}%\` }} />
              ))}
            </div>
            <span className="text-[10px] text-muted">{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}`,

  "line-area-chart": `const POINTS = [12, 18, 14, 22, 28, 24, 32];
const path = POINTS.map((y, i) => \`\${i === 0 ? "M" : "L"}\${(i / (POINTS.length - 1)) * 100} \${100 - y}\`).join(" ");

export function LineAreaChart() {
  return (
    <div className="w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs font-medium text-muted">Audience trend</p>
      <svg viewBox="0 0 100 100" className="mt-3 h-28 w-full" preserveAspectRatio="none" aria-hidden>
        <path d={\`\${path} L 100 100 L 0 100 Z\`} className="fill-accent/20" />
        <path d={path} fill="none" className="stroke-accent" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}`,

  "panel-section": `import { ADMIN_BTN_GHOST, ADMIN_INSET, ADMIN_PANEL_HEADER, ADMIN_PANEL } from "@/lib/ui/admin";

export function AdminPanelSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={ADMIN_PANEL}>
      <div className={ADMIN_PANEL_HEADER}>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <button type="button" className={\`\${ADMIN_BTN_GHOST} !min-h-7 !px-2 text-xs\`}>Refresh</button>
      </div>
      <div className={\`mx-4 mb-4 mt-3 \${ADMIN_INSET} px-3 py-2.5 text-xs text-muted\`}>{children}</div>
    </section>
  );
}`,

  "system-status": `export function SystemStatusCard() {
  return (
    <div className="w-full max-w-sm rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
        <p className="text-sm font-medium text-foreground">Morning automations</p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          Healthy
        </span>
      </div>
      <dl className="mt-3 space-y-2 text-xs">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Slack digest</dt>
          <dd className="text-foreground">08:12</dd>
        </div>
      </dl>
    </div>
  );
}`,

  "description-table": `import { ADMIN_TABLE_HEAD, ADMIN_TABLE_WRAP } from "@/lib/ui/admin";

export function DescriptionTable({ rows }: { rows: { field: string; value: React.ReactNode }[] }) {
  return (
    <div className={ADMIN_TABLE_WRAP}>
      <table className="w-full text-left text-sm">
        <thead className={ADMIN_TABLE_HEAD}>
          <tr>
            <th className="px-3 py-2 font-medium">Field</th>
            <th className="px-3 py-2 font-medium">Value</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--admin-border)]">
          {rows.map((row) => (
            <tr key={row.field} className="bg-[var(--admin-surface)]">
              <td className="px-3 py-2 text-muted">{row.field}</td>
              <td className="px-3 py-2 text-foreground">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}`,

  "data-table": `import { ADMIN_TABLE_HEAD, ADMIN_TABLE_WRAP } from "@/lib/ui/admin";

export function AdminDataTablePreview() {
  return (
    <div className={ADMIN_TABLE_WRAP}>
      <div className="max-h-48 overflow-auto">
        <table className="w-full min-w-[280px] text-left text-sm">
          <thead className={\`sticky top-0 z-[1] \${ADMIN_TABLE_HEAD}\`}>
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            <tr className="bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)]">
              <td className="px-3 py-2">Retainer — Dec</td>
              <td className="px-3 py-2 tabular-nums text-muted">₦120,000</td>
              <td className="px-3 py-2">Paid</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}`,

  "status-pills": `const PILL_STYLES = {
  success: "border-emerald-500/35 bg-emerald-500/10 text-emerald-400",
  warn: "border-[var(--admin-warn)]/40 bg-[var(--admin-warn)]/10 text-[var(--admin-warn)]",
  danger: "border-red-500/35 bg-red-500/10 text-red-300",
  neutral: "border-[var(--admin-border)] bg-[var(--admin-canvas)] text-muted",
  accent: "border-accent/40 bg-accent/10 text-accent",
} as const;

export function StatusPill({ tone, children }: { tone: keyof typeof PILL_STYLES; children: React.ReactNode }) {
  return (
    <span className={\`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium \${PILL_STYLES[tone]}\`}>
      {children}
    </span>
  );
}`,

  actions: `import { ADMIN_BTN_GHOST, ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";

export function AdminButtonGroup() {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={ADMIN_BTN_PRIMARY}>Primary</button>
      <button type="button" className={ADMIN_BTN_SECONDARY}>Secondary</button>
      <button type="button" className={ADMIN_BTN_GHOST}>Ghost</button>
    </div>
  );
}`,

  "form-fields": `import { StackwiseSelect } from "@/components/stackwise/StackwiseSelect";
import { ADMIN_INPUT } from "@/lib/ui/admin";

export function AdminFieldStack() {
  return (
    <div className="flex max-w-sm flex-col gap-3">
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">Reference</span>
        <input className={ADMIN_INPUT} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">Cadence</span>
        <StackwiseSelect
          aria-label="Cadence"
          value="monthly"
          onChange={() => {}}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "quarterly", label: "Quarterly" },
          ]}
        />
      </label>
    </div>
  );
}`,

  "empty-state": `import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";

export function AdminEmptyState({ title, detail, actionLabel }: { title: string; detail: string; actionLabel: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] px-6 py-8 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{detail}</p>
      <button type="button" className={\`\${ADMIN_BTN_SECONDARY} mt-4\`}>{actionLabel}</button>
    </div>
  );
}`,

  pagination: `export function AdminPagination({ page, totalPages, rangeLabel }: { page: number; totalPages: number; rangeLabel: string }) {
  return (
    <div className="flex items-center gap-1 text-sm text-muted">
      <button type="button" className="grid size-8 place-items-center rounded-md hover:bg-[var(--admin-surface-hover)]" aria-label="Previous page">«</button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          className={\`grid size-8 place-items-center rounded-md tabular-nums \${n === page ? "bg-[var(--admin-nav-active)] text-foreground" : "hover:bg-[var(--admin-surface-hover)]"}\`}
        >
          {n}
        </button>
      ))}
      <button type="button" className="grid size-8 place-items-center rounded-md hover:bg-[var(--admin-surface-hover)]" aria-label="Next page">»</button>
      <span className="ml-2 text-xs">{rangeLabel}</span>
    </div>
  );
}`,

  "attention-row": `import { StatusPill } from "./StatusPill";

export function AttentionListItem({
  title,
  detail,
  urgent,
}: {
  title: string;
  detail: string;
  urgent?: boolean;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--admin-surface-hover)]">
      <span className={\`mt-1 size-2 shrink-0 rounded-full \${urgent ? "bg-[var(--admin-warn)]" : "bg-accent"}\`} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted">{detail}</p>
      </div>
      {urgent ? <StatusPill tone="warn">Urgent</StatusPill> : null}
    </li>
  );
}`,

  "marc-surfaces": `export function MarcThreadStarter({ title }: { title: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#171717] p-3 text-left">
      <p className="line-clamp-2 text-sm text-[#ececec]">{title}</p>
    </div>
  );
}

export function MarcUserBubble({ text }: { text: string }) {
  return (
    <p className="max-w-[92%] rounded-lg bg-[#1a1a1a] px-3 py-2.5 text-[13px] leading-relaxed text-[#f5f5f5]">{text}</p>
  );
}`,

  toast: `// Use in client components:
import { useToast } from "@/components/ToastProvider";

export function ExampleCopyAction() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.success("Copied to clipboard")}>
      Copy
    </button>
  );
}`,

  "page-header": `import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ADMIN_BTN_PRIMARY } from "@/lib/ui/admin";

export function ExamplePageHeader() {
  return (
    <AdminPageHeader
      title="Payment links"
      description="Create links clients can pay without an invoice thread."
      actions={<button type="button" className={ADMIN_BTN_PRIMARY}>New link</button>}
    />
  );
}`,

  "sub-nav": `export function AdminSubNav({
  items,
  pathname,
}: {
  pathname: string;
  items: { href: string; label: string }[];
}) {
  return (
    <nav className="flex gap-4 border-b border-[var(--admin-border)] text-sm">
      {items.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <a
            key={item.href}
            href={item.href}
            className={\`-mb-px border-b-2 px-1 py-2.5 transition-colors \${
              active
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:border-[var(--admin-border)] hover:text-foreground"
            }\`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}`,

  "dialog-shell": `export function AdminDialog({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        className="w-full max-w-md rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="mt-4 text-sm text-muted">{children}</div>
      </div>
    </div>
  );
}`,

  "skeleton-row": `export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div className="h-3 w-24 rounded bg-[var(--admin-canvas)]" />
      <div className="mt-3 h-8 w-16 rounded bg-[var(--admin-canvas)]" />
      <div className="mt-2 h-2 w-full max-w-xs rounded bg-[var(--admin-canvas)]" />
    </div>
  );
}`,

  "filter-chips": `import { ADMIN_BTN_GHOST } from "@/lib/ui/admin";

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={\`\${ADMIN_BTN_GHOST} !min-h-8 rounded-full border px-3 text-xs \${
            value === opt.id ? "border-[var(--admin-border)] bg-[var(--admin-nav-active)] text-foreground" : "border-transparent"
          }\`}
          aria-pressed={value === opt.id}
          onClick={() => onChange(opt.id)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}`,
};

export function getBrandComponentReactCode(id: string): string {
  return (
    BRAND_COMPONENT_REACT_CODE[id] ??
    `// Snippet for "${id}" is not published yet.\n// Copy from src/components/admin/brand/showcase-parts.tsx`
  );
}