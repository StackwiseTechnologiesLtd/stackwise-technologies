import type { AlertsByDayPoint } from "@/components/stackwise/AlertsByDayCard";

/** Sixteen daily buckets — sparse x-axis labels like the reference mock. */
export function alertsByDayDemoSeries(): AlertsByDayPoint[] {
  return [
    { id: "nov-9", label: "9 Nov", routine: 42, escalated: 4, showAxisLabel: true },
    { id: "nov-10", label: "10 Nov", routine: 40, escalated: 3 },
    { id: "nov-11", label: "11 Nov", routine: 44, escalated: 5 },
    { id: "nov-12", label: "12 Nov", routine: 46, escalated: 4 },
    { id: "nov-16", label: "16 Nov", routine: 48, escalated: 6, showAxisLabel: true },
    { id: "nov-17", label: "17 Nov", routine: 45, escalated: 5 },
    { id: "nov-18", label: "18 Nov", routine: 47, escalated: 4 },
    { id: "nov-19", label: "19 Nov", routine: 43, escalated: 4 },
    { id: "nov-23", label: "23 Nov", routine: 52, escalated: 7, showAxisLabel: true },
    { id: "nov-24", label: "24 Nov", routine: 54, escalated: 8 },
    { id: "nov-25", label: "25 Nov", routine: 58, escalated: 9 },
    {
      id: "fri-27",
      label: "Fri 27",
      routine: 82,
      escalated: 14,
      showAxisLabel: true,
      tooltipTitle: "Fri 27 Nov · 96 alerts",
      tooltipDetail: "Black Friday · Eastgate Retail 38",
    },
    { id: "nov-28", label: "28 Nov", routine: 64, escalated: 10 },
    { id: "dec-1", label: "1 Dec", routine: 50, escalated: 6, showAxisLabel: true },
    { id: "dec-2", label: "2 Dec", routine: 46, escalated: 5 },
    { id: "today", label: "Today", routine: 38, escalated: 4, showAxisLabel: true },
  ];
}

export function alertsByDayWeekSeries(): AlertsByDayPoint[] {
  return [
    { id: "w1", label: "28 Oct", routine: 210, escalated: 28, showAxisLabel: true },
    { id: "w2", label: "4 Nov", routine: 245, escalated: 32, showAxisLabel: true },
    { id: "w3", label: "11 Nov", routine: 268, escalated: 36, showAxisLabel: true },
    { id: "w4", label: "18 Nov", routine: 312, escalated: 44, showAxisLabel: true },
    {
      id: "w5",
      label: "25 Nov",
      routine: 398,
      escalated: 58,
      showAxisLabel: true,
      tooltipTitle: "Week of 25 Nov · 456 alerts",
      tooltipDetail: "Black Friday week · peak escalations",
    },
    { id: "w6", label: "2 Dec", routine: 286, escalated: 38, showAxisLabel: true },
    { id: "w7", label: "This wk", routine: 198, escalated: 24, showAxisLabel: true },
  ];
}