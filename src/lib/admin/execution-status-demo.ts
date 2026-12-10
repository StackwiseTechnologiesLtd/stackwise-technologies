import type { ExecutionRunState, ExecutionStatusCardProps } from "@/components/stackwise/ExecutionStatusCard";

/** Gallery defaults — aligned with reference EXECUTION STATUS card. */
export function executionStatusDemoProps(): ExecutionStatusCardProps {
  const recentRuns = Array.from({ length: 48 }, () => "completed" as ExecutionRunState);
  recentRuns[18] = "failed";
  recentRuns[23] = "failed";
  recentRuns[41] = "failed";
  recentRuns[40] = "queued";
  recentRuns[42] = "queued";
  recentRuns[39] = "queued";
  for (let i = 43; i < 48; i++) recentRuns[i] = "running";

  return {
    totalExecutions: 648,
    successRatePercent: 88.1,
    counts: {
      completed: 571,
      running: 38,
      queued: 14,
      failed: 25,
    },
    recentRuns,
  };
}