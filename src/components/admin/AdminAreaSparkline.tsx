"use client";

import dynamic from "next/dynamic";
import type { ApexOptions } from "apexcharts";
import { formatMoney } from "@/lib/currency";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

/** Area sparkline, same shape as the watu-wetu stat cards. */
export function AdminAreaSparkline({
  values,
  labels,
  color = "#e4e4e7",
}: {
  values: number[];
  labels: string[];
  color?: string;
}) {
  const data = values.length > 1 ? values : [0, 0, 0, 0, 0, 0];
  const options: ApexOptions = {
    chart: {
      sparkline: { enabled: true },
      toolbar: { show: false },
      background: "transparent",
      fontFamily: "inherit",
      animations: { enabled: true, speed: 360 },
    },
    colors: [color],
    stroke: { curve: "smooth", width: 2 },
    fill: {
      type: "gradient",
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.35,
        opacityTo: 0.02,
        stops: [0, 100],
      },
    },
    dataLabels: { enabled: false },
    grid: { show: false, padding: { top: 6, right: 2, bottom: 0, left: 2 } },
    xaxis: {
      categories: labels,
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
    },
    yaxis: { show: false, min: 0 },
    tooltip: {
      theme: "dark",
      x: { show: true },
      y: { formatter: (value) => formatMoney(Number(value) || 0, "USD") },
    },
  };

  return (
    <div className="h-12 w-28 shrink-0">
      <Chart type="area" series={[{ name: "Amount", data }]} options={options} width="100%" height="100%" />
    </div>
  );
}
