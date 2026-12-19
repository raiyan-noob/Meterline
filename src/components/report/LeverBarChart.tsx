"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "@/lib/format";

export interface LeverChartDatum {
  key: string;
  label: string;
  savings: number;
  sharePct: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: LeverChartDatum }>;
}

function LeverTooltip({ active, payload }: CustomTooltipProps) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-box bg-base-100 border border-base-300 shadow-md px-3 py-2 text-xs space-y-0.5">
      <p className="font-semibold text-base-content">{item.label}</p>
      <p className="font-mono text-success font-semibold">
        {formatUsd(item.savings)} / month
      </p>
      <p className="text-base-content/70">
        {item.sharePct}% of self-serve savings
      </p>
    </div>
  );
}

interface LeverBarChartProps {
  data: readonly LeverChartDatum[];
}

export function LeverBarChart({ data }: LeverBarChartProps) {
  return (
    <div
      className="h-64 w-full min-w-0"
      role="img"
      aria-label="Bar chart of monthly savings by optimisation lever"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[...data]}
          accessibilityLayer={false}
          margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="currentColor"
            strokeOpacity={0.12}
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "currentColor" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tick={{ fontSize: 12, fill: "currentColor" }}
            tickFormatter={(value: number) => formatUsd(value)}
          />
          <Tooltip
            cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
            content={<LeverTooltip />}
          />
          <Bar dataKey="savings" radius={[6, 6, 0, 0]} maxBarSize={64}>
            {data.map((entry) => (
              <Cell key={entry.key} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
