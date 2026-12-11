import type { AlertsByDayPoint } from "@/components/stackwise/AlertsByDayCard";

function day(
  id: string,
  label: string,
  routine: number,
  escalated: number,
  tooltipTitle: string,
  tooltipDetail: string,
  showAxisLabel?: boolean,
): AlertsByDayPoint {
  return {
    id,
    label,
    routine,
    escalated,
    showAxisLabel,
    tooltipTitle,
    tooltipDetail,
  };
}

/** Sixteen daily buckets — sparse x-axis labels like the reference mock. */
export function alertsByDayDemoSeries(): AlertsByDayPoint[] {
  return [
    day("nov-9", "9 Nov", 42, 4, "Sun 9 Nov · 46 alerts", "Week open · Northgate queue 4", true),
    day("nov-10", "10 Nov", 40, 3, "Mon 10 Nov · 43 alerts", "Ops review · Support desk 3"),
    day("nov-11", "11 Nov", 44, 5, "Tue 11 Nov · 49 alerts", "Mid-week · Central inbox 5"),
    day("nov-12", "12 Nov", 46, 4, "Wed 12 Nov · 50 alerts", "Baseline day · Riverpoint 4"),
    day("nov-16", "16 Nov", 48, 6, "Sun 16 Nov · 54 alerts", "Weekend uptick · Westfield 6", true),
    day("nov-17", "17 Nov", 45, 5, "Mon 17 Nov · 50 alerts", "Reset Monday · Metro hub 5"),
    day("nov-18", "18 Nov", 47, 4, "Tue 18 Nov · 51 alerts", "Stable flow · Harbor site 4"),
    day("nov-19", "19 Nov", 43, 4, "Wed 19 Nov · 47 alerts", "Ticket sweep · Support desk 4"),
    day("nov-23", "23 Nov", 52, 7, "Sun 23 Nov · 59 alerts", "Pre-holiday · Eastgate 7", true),
    day("nov-24", "24 Nov", 54, 8, "Mon 24 Nov · 62 alerts", "Travel week · Airport kiosk 8"),
    day("nov-25", "25 Nov", 58, 9, "Tue 25 Nov · 67 alerts", "Promo mail · Retail pod 9"),
    day(
      "fri-27",
      "Fri 27",
      82,
      14,
      "Fri 27 Nov · 96 alerts",
      "Black Friday · Eastgate Retail 38",
      true,
    ),
    day("nov-28", "28 Nov", 64, 10, "Sat 28 Nov · 74 alerts", "Carryover · Eastgate Retail 10"),
    day("dec-1", "1 Dec", 50, 6, "Mon 1 Dec · 56 alerts", "Month open · Billing queue 6", true),
    day("dec-2", "2 Dec", 46, 5, "Tue 2 Dec · 51 alerts", "Settling · Support desk 5"),
    day("today", "Today", 38, 4, "Today · 42 alerts", "Live queue · Harbour Mall 4", true),
  ];
}

export function alertsByDayWeekSeries(): AlertsByDayPoint[] {
  return [
    day("w1", "28 Oct", 46, 6, "Week of 28 Oct · 52 alerts", "Q4 start · Region north 6", true),
    day("w2", "4 Nov", 52, 7, "Week of 4 Nov · 59 alerts", "Campaign A · Region central 7", true),
    day("w3", "11 Nov", 58, 8, "Week of 11 Nov · 66 alerts", "Campaign B · Region south 8", true),
    day("w4", "18 Nov", 66, 9, "Week of 18 Nov · 75 alerts", "Pre-BF ramp · All regions 9", true),
    day(
      "w5",
      "25 Nov",
      78,
      12,
      "Week of 25 Nov · 90 alerts",
      "Black Friday week · peak escalations",
      true,
    ),
    day("w6", "2 Dec", 62, 8, "Week of 2 Dec · 70 alerts", "Returns wave · Retail network 8", true),
    day("w7", "This wk", 48, 6, "This week · 54 alerts", "In progress · live routing 6", true),
  ];
}