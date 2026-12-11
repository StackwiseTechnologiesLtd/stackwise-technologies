/** App-wide Stackwise inputs — use these instead of raw `<select>` / bespoke popovers. */

export { StackwiseCalendar, CalendarDayAddButton } from "@/components/calendar/StackwiseCalendar";
export type { StackwiseCalendarDnD } from "@/components/calendar/StackwiseCalendar";
export { StackwiseDatePicker } from "@/components/calendar/StackwiseDatePicker";
export { StackwiseTimePicker } from "@/components/calendar/StackwiseTimePicker";
export { StackwiseColorPicker } from "@/components/calendar/StackwiseColorPicker";
export { StackwiseFilePicker } from "@/components/calendar/StackwiseFilePicker";
export type { StackwiseFilePickerAsset } from "@/components/calendar/StackwiseFilePicker";
export { StackwisePickerMonth } from "@/components/calendar/StackwisePickerMonth";
export type { CalendarDayContext, CalendarView, CalendarVisual } from "@/components/calendar/types";

export { StackwiseSelect } from "@/components/stackwise/StackwiseSelect";
export type { StackwiseSelectOption } from "@/components/stackwise/StackwiseSelect";
export { StackwiseMultiSelect } from "@/components/stackwise/StackwiseMultiSelect";
export type { StackwiseMultiSelectOption } from "@/components/stackwise/StackwiseMultiSelect";

export { SystemStatusCard } from "@/components/stackwise/SystemStatusCard";
export type {
  StatusDayState,
  SystemStatusCardProps,
  SystemStatusSeries,
} from "@/components/stackwise/SystemStatusCard";

export { MetricKpiCard, MetricKpiCardGrid } from "@/components/stackwise/MetricKpiCard";
export type {
  MetricKpiCardProps,
  MetricKpiIcon,
  MetricKpiMenuItem,
} from "@/components/stackwise/MetricKpiCard";

export { ConditionStatusRow } from "@/components/stackwise/ConditionStatusRow";
export type {
  ConditionJoin,
  ConditionStatusOption,
  ConditionStatusRowProps,
} from "@/components/stackwise/ConditionStatusRow";

export {
  ExecutionStatusCard,
  EXECUTION_STATUS_COLORS,
} from "@/components/stackwise/ExecutionStatusCard";
export type {
  ExecutionRunState,
  ExecutionStatusCardProps,
  ExecutionStatusCounts,
} from "@/components/stackwise/ExecutionStatusCard";

export { AddCardModal, PaymentCardPreview } from "@/components/stackwise/AddCardModal";
export type { AddCardFormValues, AddCardModalProps } from "@/components/stackwise/AddCardModal";

export { SignInPage } from "@/components/stackwise/SignInPage";
export type { SignInPageProps } from "@/components/stackwise/SignInPage";

export { RunCreditsCard } from "@/components/stackwise/RunCreditsCard";
export type {
  RunCreditsAgentIcon,
  RunCreditsAgentRow,
  RunCreditsCardProps,
} from "@/components/stackwise/RunCreditsCard";

export { UserProfileMenu } from "@/components/stackwise/UserProfileMenu";
export type {
  ProfileTheme,
  UserProfileMenuItemId,
  UserProfileMenuProps,
} from "@/components/stackwise/UserProfileMenu";

export { TranscriptDiffDrawer } from "@/components/stackwise/TranscriptDiffDrawer";
export type {
  TranscriptDiffDrawerProps,
  TranscriptDiffTab,
} from "@/components/stackwise/TranscriptDiffDrawer";

export { LiveConsoleDrawer } from "@/components/stackwise/LiveConsoleDrawer";
export type { LiveConsoleDrawerProps } from "@/components/stackwise/LiveConsoleDrawer";

export { RepoScanDrawer } from "@/components/stackwise/RepoScanDrawer";
export type { RepoScanDrawerProps } from "@/components/stackwise/RepoScanDrawer";

export { LiveEvalDrawer } from "@/components/stackwise/LiveEvalDrawer";
export type { LiveEvalDrawerProps, LiveEvalTab } from "@/components/stackwise/LiveEvalDrawer";

export { AlertsByDayCard } from "@/components/stackwise/AlertsByDayCard";
export type {
  AlertsByDayCardProps,
  AlertsByDayMenuItem,
  AlertsByDayPoint,
  AlertsRange,
} from "@/components/stackwise/AlertsByDayCard";