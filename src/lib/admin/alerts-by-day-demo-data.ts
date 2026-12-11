import type { AlertsByDayPoint } from "@/components/stackwise/AlertsByDayCard";

export function alertsByDayDemoSeries(): AlertsByDayPoint[] {
  return [
    { id: "nov-9", label: "9 Nov", routine: 38, escalated: 5 },
    { id: "nov-11", label: "11 Nov", routine: 44, escalated: 6 },
    { id: "nov-13", label: "13 Nov", routine: 41, escalated: 4 },
    { id: "nov-15", label: "15 Nov", routine: 46, escalated: 7 },
    { id: "nov-16", label: "16 Nov", routine: 52, escalated: 8 },
    { id: "nov-18", label: "18 Nov", routine: 48, escalated: 6 },
    { id: "nov-20", label: "20 Nov", routine: 45, escalated: 5 },
    { id: "nov-22", label: "22 Nov", routine: 50, escalated: 9 },
    { id: "nov-23", label: "23 Nov", routine: 55, escalated: 10 },
    { id: "nov-24", label: "24 Nov", routine: 58, escalated: 11 },
    { id: "nov-25", label: "25 Nov", routine: 62, escalated: 12 },
    { id: "nov-26", label: "26 Nov", routine: 70, escalated: 13 },
    {
      id: "fri-27",
      label: "Fri 27",
      routine: 82,
      escalated: 14,
      tooltipTitle: "Fri 27 Nov · 96 alerts",
      tooltipDetail: "Black Friday · Eastgate Retail 38",
    },
    { id: "nov-28", label: "28 Nov", routine: 74, escalated: 12 },
    { id: "nov-29", label: "29 Nov", routine: 68, escalated: 10 },
    { id: "dec-1", label: "1 Dec", routine: 56, escalated: 8 },
    { id: "dec-3", label: "3 Dec", routine: 49, escalated: 7 },
    { id: "dec-5", label: "5 Dec", routine: 43, escalated: 5 },
    { id: "dec-7", label: "7 Dec", routine: 40, escalated: 4 },
    { id: "today", label: "Today", routine: 36, escalated: 6 },
  ];
}

export function alertsByDayWeekSeries(): AlertsByDayPoint[] {
  return [
    { id: "w1", label: "28 Oct", routine: 210, escalated: 28 },
    { id: "w2", label: "4 Nov", routine: 245, escalated: 32 },
    { id: "w3", label: "11 Nov", routine: 268, escalated: 36 },
    { id: "w4", label: "18 Nov", routine: 312, escalated: 44 },
    {
      id: "w5",
      label: "25 Nov",
      routine: 398,
      escalated: 58,
      tooltipTitle: "Week of 25 Nov · 456 alerts",
      tooltipDetail: "Black Friday week · peak escalations",
    },
    { id: "w6", label: "2 Dec", routine: 286, escalated: 38 },
    { id: "w7", label: "This wk", routine: 198, escalated: 24 },
  ];
}