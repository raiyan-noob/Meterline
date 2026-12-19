import type { ReportResult } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";

interface HeadlineStatsProps {
  result: ReportResult;
}

export function HeadlineStats({ result }: HeadlineStatsProps) {
  const pct = Math.round(result.savingsPercent);
  const lineCount = result.lines.length;

  return (
    <section aria-label="Headline cost savings" className="space-y-3">
      <div className="stats stats-vertical md:stats-horizontal w-full meterline-surface border border-base-300/80 shadow-sm">
        <div className="stat transition-colors hover:bg-base-200/40">
          <div className="stat-title">Current monthly spend</div>
          <div className="stat-value text-3xl sm:text-4xl">
            {formatUsd(result.currentMonthly)}
          </div>
          <div className="stat-desc">
            {lineCount} {lineCount === 1 ? "workload line" : "workload lines"}{" "}
            at official list rates
          </div>
        </div>

        <div className="stat transition-colors hover:bg-base-200/40">
          <div className="stat-title">Optimised monthly spend</div>
          <div className="stat-value text-3xl sm:text-4xl">
            {formatUsd(result.optimisedMonthly)}
          </div>
          <div className="stat-desc">
            {pct > 0
              ? `${pct}% lower via self-serve levers`
              : "Already lean at current rates"}
          </div>
        </div>

        <div className="stat transition-colors hover:bg-base-200/40">
          <div className="stat-title">Estimated annual savings</div>
          <div
            className={`stat-value text-3xl sm:text-4xl ${
              result.monthlySavings >= 50 ? "text-success" : ""
            }`}
          >
            {formatUsd(result.annualSavings)}
          </div>
          <div className="stat-desc">
            {formatUsd(result.monthlySavings)} / month saved
          </div>
        </div>
      </div>

      {result.committedCapacity.monthlySavings >= 1 && (
        <p className="text-sm text-base-content/75 px-1">
          Separately, Meterline&apos;s flat{" "}
          {Math.round(result.committedCapacity.discountRate * 100)}% committed
          capacity on remaining spend could save an additional{" "}
          <span className="font-semibold text-base-content">
            {formatUsd(result.committedCapacity.monthlySavings)}/month
          </span>{" "}
          ({formatUsd(result.committedCapacity.annualSavings)}/year).
        </p>
      )}
    </section>
  );
}
