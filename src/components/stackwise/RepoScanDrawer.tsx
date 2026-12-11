"use client";

import { useMemo, useState } from "react";

import "./repo-scan-drawer.css";

export type RepoScanDrawerProps = {
  repoName?: string;
  orgPath?: string;
  language?: string;
  owner?: string;
  scanBadge?: string;
  coverageLabel?: string;
  openFindingsCount?: number;
  branchCount?: number;
  onClose?: () => void;
  onOpenGitHub?: () => void;
  onSettings?: () => void;
  onScanNow?: () => void;
  className?: string;
};

type ScanChartDay = {
  dateLabel: string;
  code: number;
  pentest: number;
  codeScanCount: number;
  findings?: number;
};

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function addDays(month: number, day: number, offset: number): { month: number; day: number } {
  const d = new Date(2026, month, day + offset);
  return { month: d.getMonth(), day: d.getDate() };
}

function buildScanChartDays(): ScanChartDay[] {
  const codeHeights = [
    0.42, 0.38, 0.55, 0.48, 0.52, 0.44, 0.61, 0.58, 0.5, 0.47, 0.63, 0.59, 0.54, 0.49, 0.66, 0.62, 0.57, 0.51,
    0.68, 0.64, 0.72, 0.45, 0.53, 0.6, 0.56, 0.49, 0.58, 0.65, 0.61, 0.55,
  ];
  return codeHeights.map((code, i) => {
    const { month, day } = addDays(6, 22, i);
    const dateLabel = `${MONTHS_SHORT[month]} ${day}`;
    const pentest = i === 20 ? 0.38 : i % 7 === 3 ? 0.22 : 0;
    const findings = pentest >= 0.35 ? 8 : pentest > 0 ? 3 : undefined;
    return {
      dateLabel,
      code,
      pentest,
      codeScanCount: Math.round(2 + code * 5),
      findings,
    };
  });
}

const SCAN_CHART_DAYS = buildScanChartDays();

const BRANCHES = [
  { name: "main", sub: "default · protected", scanned: "4m ago", icon: "lock" as const },
  { name: "release/2026.08", sub: "release", scanned: "2h ago", icon: "tag" as const },
  { name: "fix/invoice-tenant", sub: "PR #412 · fix for #128", scanned: "3h ago", icon: "pr" as const },
];

const OPEN_FINDINGS = [
  {
    title: "Invoice access control",
    severity: "Critical",
    id: "#128",
    severityClass: "critical" as const,
    status: "Fix ready",
    statusClass: "ready" as const,
  },
  {
    title: "XSS in invoice notes",
    severity: "High",
    id: "#126",
    severityClass: "high" as const,
    status: "In review",
    statusClass: "review" as const,
  },
  {
    title: "Refunds skip audit log",
    severity: "Medium",
    id: "#137",
    severityClass: "medium" as const,
    status: "In triage",
    statusClass: "triage" as const,
  },
];

const SETTINGS_DEFAULT = {
  pushScan: true,
  weeklyPentest: true,
  blockCritical: false,
};

export function RepoScanDrawer({
  repoName = "billing-api",
  orgPath = "ledgerly/billing-api",
  language = "TypeScript",
  owner = "Sam Carter",
  scanBadge = "Both",
  coverageLabel = "96% coverage",
  openFindingsCount = 3,
  branchCount = 6,
  onClose,
  onOpenGitHub,
  onSettings,
  onScanNow,
  className = "",
}: RepoScanDrawerProps) {
  const [settings, setSettings] = useState(SETTINGS_DEFAULT);

  function toggleSetting(key: keyof typeof SETTINGS_DEFAULT) {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sw-rs-drawer-title"
      className={`sw-rs-drawer ${className}`.trim()}
    >
      <header className="sw-rs-header shrink-0">
        <div className="sw-rs-header-main">
          <div className="sw-rs-title-row">
            <GitHubIcon />
            <h2 id="sw-rs-drawer-title" className="sw-rs-title">
              {repoName}
            </h2>
          </div>
          <p className="sw-rs-meta">
            {orgPath} · {language} · {owner}
          </p>
          <div className="sw-rs-badges">
            <span className="sw-rs-badge sw-rs-badge-both">{scanBadge}</span>
            <span className="sw-rs-badge sw-rs-badge-coverage">{coverageLabel}</span>
            <span className="sw-rs-badge sw-rs-badge-open">{openFindingsCount} open</span>
          </div>
        </div>
        <button type="button" className="sw-rs-icon-btn" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>

      <div className="sw-rs-scroll">
        <section className="sw-rs-section" aria-labelledby="sw-rs-history-title">
          <div className="sw-rs-section-head">
            <h3 id="sw-rs-history-title" className="sw-rs-section-title">
              Scan history
            </h3>
            <span className="sw-rs-section-meta">30 days</span>
          </div>
          <div className="sw-rs-kpi-grid">
            <Kpi label="Scans" value="112" />
            <Kpi label="Avg duration" value="4m 12s" />
            <Kpi label="Failed" value="0" />
            <Kpi label="Last scan" value="4m ago" />
          </div>
          <ScanChart days={SCAN_CHART_DAYS} />
          <div className="sw-rs-legend">
            <span>
              <i style={{ background: "#3b82f6" }} /> Code scans
            </span>
            <span>
              <i style={{ background: "#a855f7" }} /> AI pentest (weekly)
            </span>
          </div>
        </section>

        <section className="sw-rs-section" aria-labelledby="sw-rs-branches-title">
          <div className="sw-rs-section-head">
            <h3 id="sw-rs-branches-title" className="sw-rs-section-title">
              Branches
            </h3>
            <span className="sw-rs-section-meta">{branchCount}</span>
          </div>
          <div className="sw-rs-list">
            {BRANCHES.map((branch) => (
              <div key={branch.name} className="sw-rs-row">
                <span className="sw-rs-row-icon" aria-hidden>
                  <BranchIcon kind={branch.icon} />
                </span>
                <span>
                  <span className="sw-rs-row-title">{branch.name}</span>
                  <span className="sw-rs-row-sub">{branch.sub}</span>
                </span>
                <span className="sw-rs-row-meta">Scanned {branch.scanned}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="sw-rs-section" aria-labelledby="sw-rs-findings-title">
          <div className="sw-rs-section-head">
            <h3 id="sw-rs-findings-title" className="sw-rs-section-title">
              Open findings
            </h3>
            <span className="sw-rs-section-meta">{openFindingsCount}</span>
          </div>
          <div className="sw-rs-list">
            {OPEN_FINDINGS.map((item) => (
              <div key={item.id} className="sw-rs-finding">
                <div>
                  <p className="sw-rs-finding-title">{item.title}</p>
                  <p className={`sw-rs-severity sw-rs-severity-${item.severityClass}`}>
                    {item.severity} · {item.id}
                  </p>
                </div>
                <span className={`sw-rs-status-chip sw-rs-status-${item.statusClass}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="sw-rs-section" aria-labelledby="sw-rs-settings-title">
          <div className="sw-rs-section-head">
            <h3 id="sw-rs-settings-title" className="sw-rs-section-title">
              Scan settings
            </h3>
          </div>
          <SettingRow
            title="Code scan on every push"
            sub="main and open PRs"
            on={settings.pushScan}
            onToggle={() => toggleSetting("pushScan")}
          />
          <SettingRow
            title="Weekly AI pentest"
            sub="Tue 02:00 · staging"
            on={settings.weeklyPentest}
            onToggle={() => toggleSetting("weeklyPentest")}
          />
          <SettingRow
            title="Block merge on critical"
            sub="Required GitHub check"
            on={settings.blockCritical}
            onToggle={() => toggleSetting("blockCritical")}
          />
        </section>
      </div>

      <footer className="sw-rs-footer shrink-0">
        <button type="button" className="sw-rs-link" onClick={onOpenGitHub}>
          <GitHubIcon />
          Open on GitHub
        </button>
        <div className="sw-rs-footer-actions">
          <button type="button" className="sw-rs-btn-outline" onClick={onSettings}>
            <GearIcon />
            Settings
          </button>
          <button type="button" className="sw-rs-btn-primary" onClick={onScanNow}>
            <ScanIcon />
            Scan now
          </button>
        </div>
      </footer>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="sw-rs-kpi-label">{label}</p>
      <p className="sw-rs-kpi-value">{value}</p>
    </div>
  );
}

function scanDayTooltip(day: ScanChartDay): string {
  if (day.pentest > 0.25) {
    return `Pentest ${day.dateLabel} · ${day.findings ?? 0} found`;
  }
  return `Code scans ${day.dateLabel} · ${day.codeScanCount} runs`;
}

const CHART_VIEW_W = 448;
const CHART_VIEW_H = 108;
const CHART_MARGIN_TOP = 8;
const CHART_BASELINE = CHART_VIEW_H - 6;
const CHART_PLOT_H = CHART_BASELINE - CHART_MARGIN_TOP;
const CHART_BAR_GAP = 2;

type BarGeom = {
  x: number;
  width: number;
  codeH: number;
  pentestH: number;
  day: ScanChartDay;
};

function chartBarGeometry(days: ScanChartDay[]): BarGeom[] {
  const n = days.length;
  if (n === 0) return [];
  const barWidth = (CHART_VIEW_W - CHART_BAR_GAP * (n - 1)) / n;
  const maxStack = Math.max(...days.map((d) => d.code + d.pentest), 0.01);
  return days.map((day, i) => {
    const stack = day.code + day.pentest;
    const totalH = (stack / maxStack) * CHART_PLOT_H;
    const pentestH = stack > 0 ? (day.pentest / stack) * totalH : 0;
    const codeH = totalH - pentestH;
    return {
      x: i * (barWidth + CHART_BAR_GAP),
      width: barWidth,
      codeH,
      pentestH,
      day,
    };
  });
}

function ScanChart({ days }: { days: ScanChartDay[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const activeIndex = hovered ?? focusIndex;
  const activeDay = activeIndex !== null ? days[activeIndex] : null;
  const bars = useMemo(() => chartBarGeometry(days), [days]);

  return (
    <div className="sw-rs-chart-wrap">
      {activeDay ? (
        <div
          className="sw-rs-chart-tip-floating"
          style={{ left: `${((activeIndex! + 0.5) / days.length) * 100}%` }}
          aria-hidden
        >
          {scanDayTooltip(activeDay)}
        </div>
      ) : null}
      <svg
        className="sw-rs-chart-svg"
        viewBox={`0 0 ${CHART_VIEW_W} ${CHART_VIEW_H}`}
        role="group"
        aria-label="Scan history bar chart, last 30 days"
        onMouseLeave={() => setHovered(null)}
      >
        {bars.map((bar, i) => {
          const active = activeIndex === i;
          const dim = activeIndex !== null && !active;
          const opacity = dim ? 0.28 : 1;
          const codeY = CHART_BASELINE - bar.codeH;
          const pentestY = CHART_BASELINE - bar.codeH - bar.pentestH;
          const label = scanDayTooltip(bar.day);
          return (
            <g
              key={`${bar.day.dateLabel}-${i}`}
              className={active ? "sw-rs-chart-bar-active" : undefined}
              opacity={opacity}
            >
              <rect
                x={bar.x}
                y={CHART_MARGIN_TOP}
                width={bar.width}
                height={CHART_PLOT_H}
                className="sw-rs-chart-hit"
                tabIndex={0}
                role="graphics-symbol"
                aria-label={label}
                onMouseEnter={() => setHovered(i)}
                onFocus={() => setFocusIndex(i)}
                onBlur={() => setFocusIndex(null)}
              >
                <title>{label}</title>
              </rect>
              {bar.codeH > 0 ? (
                <rect
                  x={bar.x}
                  y={codeY}
                  width={bar.width}
                  height={bar.codeH}
                  className="sw-rs-chart-code"
                  rx={1.5}
                  pointerEvents="none"
                />
              ) : null}
              {bar.pentestH > 0 ? (
                <rect
                  x={bar.x}
                  y={pentestY}
                  width={bar.width}
                  height={bar.pentestH}
                  className="sw-rs-chart-pentest"
                  rx={1.5}
                  pointerEvents="none"
                />
              ) : null}
            </g>
          );
        })}
      </svg>
      <div className="sw-rs-chart-axis">
        <span>{days[0]?.dateLabel ?? "Jul 22"}</span>
        <span>{days[days.length - 1]?.dateLabel ?? "Aug 20"}</span>
      </div>
      <p className="sw-rs-chart-caption" aria-live="polite">
        {activeDay ? scanDayTooltip(activeDay) : "Hover or focus a day to inspect scan activity"}
      </p>
    </div>
  );
}

function SettingRow({
  title,
  sub,
  on,
  onToggle,
}: {
  title: string;
  sub: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="sw-rs-setting">
      <div>
        <p className="sw-rs-setting-title">{title}</p>
        <p className="sw-rs-setting-sub">{sub}</p>
      </div>
      <button
        type="button"
        className="sw-rs-toggle"
        role="switch"
        aria-checked={on}
        data-on={on}
        onClick={onToggle}
      >
        <span className="sw-rs-toggle-thumb" />
      </button>
    </div>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-[#e5e5e5]" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function BranchIcon({ kind }: { kind: "lock" | "tag" | "pr" }) {
  const className = "sw-rs-branch-icon";

  if (kind === "lock") {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
        <path
          fillRule="evenodd"
          d="M4 4.75C4 3.784 4.784 3 5.75 3h4.5c.966 0 1.75.784 1.75 1.75v1.5h.75A1.75 1.75 0 0 1 14.75 7.75v5.5A1.75 1.75 0 0 1 13 15H3a1.75 1.75 0 0 1-1.75-1.75v-5.5A1.75 1.75 0 0 1 3 6.25h.75v-1.5Zm1.75 0v1.5h4.5v-1.5a.25.25 0 0 0-.25-.25h-4a.25.25 0 0 0-.25.25Z"
        />
      </svg>
    );
  }

  if (kind === "tag") {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
        <path d="M1 7.775V2.75C1 1.784 1.784 1 2.75 1h5.025c.464 0 .91.184 1.238.513l6.25 6.25a1.75 1.75 0 0 1 0 2.474l-5.026 5.026a1.75 1.75 0 0 1-2.474 0l-6.25-6.25A1.752 1.752 0 0 1 1 7.775Zm1.5 0c0 .066.026.13.073.177l6.25 6.25a.25.25 0 0 0 .354 0l5.025-5.025a.25.25 0 0 0 0-.354l-6.25-6.25a.25.25 0 0 0-.177-.073H2.75a.25.25 0 0 0-.25.25v5.025Z" />
        <path d="M6.25 4.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="4.5" cy="4.25" r="2.1" />
      <circle cx="4.5" cy="11.75" r="2.1" />
      <path d="M6.6 4.25h3.65a2.65 2.65 0 0 1 2.65 2.65v1.35" />
      <path d="M6.6 11.75H9.1a1.85 1.85 0 1 0 0-3.7H7.9" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4.25 4.25 11.75 11.75M11.75 4.25 4.25 11.75" strokeLinecap="round" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="8" cy="8" r="2.25" />
      <path
        d="M8 1.5v1.2M8 13.3v1.2M1.5 8h1.2M13.3 8h1.2M3.1 3.1l.85.85M12.05 12.05l.85.85M12.9 3.1l-.85.85M3.95 12.05l-.85.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ScanIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M2.5 5V3a.5.5 0 0 1 .5-.5H5M11 2.5h1.5a.5.5 0 0 1 .5.5v1.5M13.5 11v1.5a.5.5 0 0 1-.5.5H11M5 13.5H3.5a.5.5 0 0 1-.5-.5V11" />
      <rect x="5" y="5" width="6" height="6" rx="0.75" />
    </svg>
  );
}