/** Modal chrome per component — height/width tuned to each playground. */
export type StackwisePlaygroundLayout = {
  dialogMaxWidth: string;
  bodyClass: string;
  innerClass: string;
};

const DEFAULT: StackwisePlaygroundLayout = {
  dialogMaxWidth: "max-w-2xl",
  bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
  innerClass: "pb-6 pt-1",
};

const LAYOUT: Record<string, StackwisePlaygroundLayout> = {
  "date-picker": {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] min-h-[22rem] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
    innerClass: "pb-56 pt-1",
  },
  "time-picker": {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] min-h-[22rem] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
    innerClass: "pb-56 pt-1",
  },
  "color-picker": {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] min-h-[14rem] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
    innerClass: "pb-40 pt-1",
  },
  "file-picker": {
    dialogMaxWidth: "max-w-2xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] min-h-[16rem] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
    innerClass: "pb-8 pt-1",
  },
  select: {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
    innerClass: "pb-44 pt-1",
  },
  "multi-select": {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-6",
    innerClass: "pb-44 pt-1",
  },
  calendar: {
    dialogMaxWidth: "max-w-4xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] min-h-[28rem] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-4 pt-0",
  },
  "admin-data-table": {
    dialogMaxWidth: "max-w-4xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] min-h-[24rem] overflow-y-auto overflow-x-hidden p-3 sm:p-4",
    innerClass: "pb-2 pt-0",
  },
  "admin-panel-pagination": {
    dialogMaxWidth: "max-w-md",
    bodyClass: "overflow-visible p-4 sm:p-6",
    innerClass: "pb-2 pt-1",
  },
  "system-status-card": {
    dialogMaxWidth: "max-w-2xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-4 pt-0",
  },
  "metric-kpi-cards": {
    dialogMaxWidth: "max-w-6xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-4 pt-0",
  },
  "condition-status": {
    dialogMaxWidth: "max-w-3xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-44 pt-0",
  },
  "execution-status-card": {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-4 pt-0",
  },
  "add-card-modal": {
    dialogMaxWidth: "max-w-3xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-3 sm:p-4",
    innerClass: "pb-2 pt-0",
  },
  "sign-in-page": {
    dialogMaxWidth: "max-w-6xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-2 sm:p-3",
    innerClass: "pb-2 pt-0 w-full",
  },
  "run-credits-card": {
    dialogMaxWidth: "max-w-xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-4 pt-0",
  },
  "user-profile-menu": {
    dialogMaxWidth: "max-w-sm",
    bodyClass: "overflow-visible p-4 sm:p-5",
    innerClass: "pb-2 pt-0",
  },
  "transcript-diff-drawer": {
    dialogMaxWidth: "max-w-5xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-2 sm:p-3",
    innerClass: "pb-2 pt-0 w-full",
  },
  "live-console-drawer": {
    dialogMaxWidth: "max-w-2xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-2 sm:p-3",
    innerClass: "pb-2 pt-0 w-full",
  },
  "repo-scan-drawer": {
    dialogMaxWidth: "max-w-lg",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-2 sm:p-3",
    innerClass: "pb-2 pt-0 w-full",
  },
  "live-eval-drawer": {
    dialogMaxWidth: "max-w-2xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-2 sm:p-3",
    innerClass: "pb-2 pt-0 w-full",
  },
  "alerts-by-day-card": {
    dialogMaxWidth: "max-w-2xl",
    bodyClass: "max-h-[calc(92dvh-5.5rem)] overflow-y-auto overflow-x-hidden p-4 sm:p-5",
    innerClass: "pb-4 pt-0",
  },
};

export function stackwisePlaygroundLayout(slug: string): StackwisePlaygroundLayout {
  return LAYOUT[slug] ?? DEFAULT;
}