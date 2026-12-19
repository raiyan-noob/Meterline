import type { LeverChartDatum } from "@/components/report/LeverBarChart";
import { LeverChartLazy } from "@/components/report/LeverChartLazy";
import {
  LEVER_NAMES,
  type LeverName,
  type LeverTotals,
} from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";

const LEVER_META: Record<LeverName, { label: string; color: string }> = {
  downgrade: { label: "Model switch", color: "var(--color-primary)" },
  routing: { label: "Routing", color: "var(--color-info)" },
  caching: { label: "Prompt caching", color: "var(--color-accent)" },
  batch: { label: "Batch / Off-Peak", color: "var(--color-success)" },
};

interface LeverChartSectionProps {
  leverTotals: LeverTotals;
  monthlySavings: number;
}

export function LeverChartSection({
  leverTotals,
  monthlySavings,
}: LeverChartSectionProps) {
  const hasSavings = monthlySavings >= 0.01;

  const data: LeverChartDatum[] = LEVER_NAMES.map((lever) => {
    const savings = Math.max(0, leverTotals[lever]);
    const sharePct =
      hasSavings ? Math.round((savings / monthlySavings) * 100) : 0;
    return {
      key: lever,
      label: LEVER_META[lever].label,
      savings: Math.round(savings * 100) / 100,
      sharePct,
      color: LEVER_META[lever].color,
    };
  });

  const topLever = [...data].sort((a, b) => b.savings - a.savings)[0];
  const activeCount = data.filter((d) => d.savings >= 0.01).length;

  const summarySentence = !hasSavings
    ? "None of the four self-serve levers (model switch, routing, prompt caching, or batch pricing) produced additional savings on this workload."
    : activeCount === 1
      ? `All ${formatUsd(monthlySavings)}/month in self-serve savings comes from ${topLever.label.toLowerCase()}.`
      : `${topLever.label} is the largest lever at ${formatUsd(topLever.savings)}/month (${topLever.sharePct}% of the ${formatUsd(monthlySavings)}/month total across ${activeCount} levers).`;

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="card meterline-surface border border-base-300/80 shadow-sm"
    >
      <div className="card-body gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="lever-chart-heading" className="text-xl font-bold">
              Savings by optimisation lever
            </h2>
            <p className="text-xs text-base-content/70">
              Applied sequentially (model switch → routing → caching → batch) so
              no savings are double-counted.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-base-content/80">
            Total: {formatUsd(monthlySavings)}/mo
          </span>
        </div>

        {hasSavings && <LeverChartLazy data={data} />}

        {/* Accessible text summary + structured breakdown for screen readers & zero-JS */}
        <div className="space-y-3 border-t border-base-200 pt-3">
          <p className="text-sm text-base-content/85">{summarySentence}</p>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.map((item) => (
              <div
                key={item.key}
                className="rounded-box bg-base-200/65 border border-transparent px-3 py-2 space-y-0.5 transition-colors hover:border-primary/30 hover:bg-base-200"
              >
                <dt className="text-xs text-base-content/75">{item.label}</dt>
                <dd className="font-mono text-sm font-semibold">
                  {formatUsd(item.savings)}/mo
                  {item.savings >= 0.01 && (
                    <span className="text-xs font-normal text-base-content/75 ml-1">
                      ({item.sharePct}%)
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
