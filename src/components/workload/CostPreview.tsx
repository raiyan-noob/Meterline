"use client";

import type { LeverName, ReportResult } from "@/lib/engine/types";

const LEVER_LABELS: Record<LeverName, string> = {
  downgrade: "Model switch",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch / Off-Peak",
};

function formatUsd(amount: number): string {
  const abs = Math.abs(amount);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: abs > 0 && abs < 100 ? 2 : 0,
    maximumFractionDigits: abs > 0 && abs < 100 ? 2 : 0,
  }).format(amount);
}

interface CostPreviewProps {
  report: ReportResult | null;
}

export function CostPreview({ report }: CostPreviewProps) {
  if (!report) {
    return (
      <section
        aria-label="Live cost preview"
        className="card bg-base-100 border border-base-300 shadow-sm"
      >
        <div className="card-body p-5 text-sm text-base-content/70">
          Fix the highlighted fields above to preview your estimated monthly and
          annual savings.
        </div>
      </section>
    );
  }

  const activeLevers = (
    Object.entries(report.leverTotals) as [LeverName, number][]
  ).filter(([, saved]) => saved >= 0.01);

  const pct = Math.round(report.savingsPercent);

  return (
    <section
      aria-label="Live cost preview"
      aria-live="polite"
      className="space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-base-content/70">
          Instant estimate
        </h3>
        <span className="text-xs text-base-content/75">
          Prices checked {report.pricingVersion}
        </span>
      </div>

      <div className="stats stats-vertical sm:stats-horizontal w-full meterline-surface border border-base-300/80 shadow-sm">
        <div className="stat transition-colors hover:bg-base-200/40">
          <div className="stat-title">Current monthly</div>
          <div className="stat-value text-2xl sm:text-3xl">
            {formatUsd(report.currentMonthly)}
          </div>
          <div className="stat-desc">
            {report.lines.length}{" "}
            {report.lines.length === 1 ? "workload line" : "workload lines"} at
            list rates
          </div>
        </div>

        <div className="stat transition-colors hover:bg-base-200/40">
          <div className="stat-title">Optimised monthly</div>
          <div className="stat-value text-2xl sm:text-3xl">
            {formatUsd(report.optimisedMonthly)}
          </div>
          <div className="stat-desc">
            {pct > 0 ? `${pct}% lower via self-serve levers` : "Already lean"}
          </div>
        </div>

        <div className="stat transition-colors hover:bg-base-200/40">
          <div className="stat-title">Est. annual savings</div>
          <div
            className={`stat-value text-2xl sm:text-3xl ${
              report.monthlySavings >= 50 ? "text-success" : ""
            }`}
          >
            {formatUsd(report.annualSavings)}
          </div>
          <div className="stat-desc">
            {formatUsd(report.monthlySavings)} / month saved
          </div>
        </div>
      </div>

      <div className="card meterline-surface border border-base-300/80 shadow-sm">
        <div className="card-body gap-2 p-4 text-sm">
          {report.currentMonthly < 0.01 ? (
            <p className="text-base-content/80">
              Enter a monthly request volume and token counts above to estimate
              your current spend and savings.
            </p>
          ) : report.savingsBand === "efficient" ? (
            <p className="text-base-content/80">
              Your setup is already efficient (under $50/month in self-serve
              savings). We won&apos;t invent savings that aren&apos;t there.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-base-content/70">
                Savings breakdown:
              </span>
              {activeLevers.map(([lever, saved]) => (
                <span
                  key={lever}
                  className="badge badge-soft badge-success badge-sm font-mono"
                >
                  {LEVER_LABELS[lever]}: {formatUsd(saved)}/mo
                </span>
              ))}
            </div>
          )}

          {report.committedCapacity.monthlySavings >= 1 && (
            <p className="text-xs text-base-content/70">
              Additional{" "}
              <span className="font-semibold text-base-content">
                {formatUsd(report.committedCapacity.monthlySavings)}/mo
              </span>{" "}
              ({formatUsd(report.committedCapacity.annualSavings)}/yr) possible
              with Meterline&apos;s flat 20% committed-capacity discount on
              remaining spend.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
