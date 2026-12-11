import fs from "node:fs";
import path from "node:path";

/** Gallery slug → repo source file (primary component file). */
const STACKWISE_SOURCE_FILES: Record<string, string> = {
  "date-picker": "src/components/calendar/StackwiseDatePicker.tsx",
  "time-picker": "src/components/calendar/StackwiseTimePicker.tsx",
  "color-picker": "src/components/calendar/StackwiseColorPicker.tsx",
  "file-picker": "src/components/calendar/StackwiseFilePicker.tsx",
  select: "src/components/stackwise/StackwiseSelect.tsx",
  "multi-select": "src/components/stackwise/StackwiseMultiSelect.tsx",
  calendar: "src/components/calendar/StackwiseCalendar.tsx",
  "admin-data-table": "src/components/admin/AdminDataTable.tsx",
  "admin-panel-pagination": "src/components/admin/AdminPanelPagination.tsx",
  "system-status-card": "src/components/stackwise/SystemStatusCard.tsx",
  "metric-kpi-cards": "src/components/stackwise/MetricKpiCard.tsx",
  "condition-status": "src/components/stackwise/ConditionStatusRow.tsx",
  "execution-status-card": "src/components/stackwise/ExecutionStatusCard.tsx",
  "add-card-modal": "src/components/stackwise/AddCardModal.tsx",
  "sign-in-page": "src/components/stackwise/SignInPage.tsx",
  "run-credits-card": "src/components/stackwise/RunCreditsCard.tsx",
  "user-profile-menu": "src/components/stackwise/UserProfileMenu.tsx",
  "transcript-diff-drawer": "src/components/stackwise/TranscriptDiffDrawer.tsx",
  "live-console-drawer": "src/components/stackwise/LiveConsoleDrawer.tsx",
  "repo-scan-drawer": "src/components/stackwise/RepoScanDrawer.tsx",
  "live-eval-drawer": "src/components/stackwise/LiveEvalDrawer.tsx",
  "alerts-by-day-card": "src/components/stackwise/AlertsByDayCard.tsx",
};

export function loadStackwiseComponentSources(): Record<string, string> {
  const root = process.cwd();
  const out: Record<string, string> = {};
  for (const [slug, rel] of Object.entries(STACKWISE_SOURCE_FILES)) {
    const absolute = path.join(root, rel);
    if (fs.existsSync(absolute)) {
      out[slug] = fs.readFileSync(absolute, "utf8");
    }
  }
  return out;
}

export function stackwiseSourcePath(slug: string): string | undefined {
  return STACKWISE_SOURCE_FILES[slug];
}