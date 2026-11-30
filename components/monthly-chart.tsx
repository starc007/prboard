"use client";

import { BarChart, BarChartLegend, BarChartPlot, BarChartTooltip } from "@/components/charts/bar-chart";
import { MONTHS, formatCount } from "@/lib/format";
import type { MonthStat } from "@/lib/db";

export function MonthlyChart({ months }: { months: MonthStat[] }) {
  const series = [
    { id: "external", name: "Others' repos", color: "var(--series-external)", values: months.map((m) => m.external) },
    { id: "own", name: "Own repos", color: "var(--series-own)", values: months.map((m) => m.total - m.external) },
  ];

  return (
    <BarChart
      series={series}
      categories={MONTHS}
      layout="stacked"
      label="Merged PRs per month"
      formatValue={formatCount}
    >
      <BarChartPlot height={140} />
      <BarChartTooltip className="rounded-2xl py-2.5" />
      <BarChartLegend />
    </BarChart>
  );
}
