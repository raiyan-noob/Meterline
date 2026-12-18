"use client";

import dynamic from "next/dynamic";
import type { LeverChartDatum } from "@/components/report/LeverBarChart";

const DynamicLeverBarChart = dynamic(
  () =>
    import("@/components/report/LeverBarChart").then(
      (mod) => mod.LeverBarChart,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="skeleton h-64 w-full rounded-box"
        aria-hidden="true"
      />
    ),
  },
);

export function LeverChartLazy({
  data,
}: {
  data: readonly LeverChartDatum[];
}) {
  return <DynamicLeverBarChart data={data} />;
}
