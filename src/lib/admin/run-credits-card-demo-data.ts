import type { RunCreditsCardProps } from "@/components/stackwise/RunCreditsCard";

/** Gallery defaults — aligned with reference Run credits card. */
export function runCreditsDemoProps(): RunCreditsCardProps {
  return {
    dayOfCycle: 26,
    cycleDays: 30,
    usedPercent: 68,
    creditsLeft: 31840,
    creditsTotal: 100000,
    creditsUsed: 68160,
    creditsPace: 78648,
  };
}