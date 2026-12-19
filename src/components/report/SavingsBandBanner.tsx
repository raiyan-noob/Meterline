import type { ReportResult } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";

interface SavingsBandBannerProps {
  result: ReportResult;
}

export function SavingsBandBanner({ result }: SavingsBandBannerProps) {
  const {
    savingsBand,
    currentMonthly,
    monthlySavings,
    annualSavings,
    optimisedMonthly,
    committedCapacity,
  } = result;

  if (currentMonthly < 0.01) {
    return (
      <section
        aria-label="Zero spend notice"
        className="card bg-base-100 border border-base-300 shadow-sm"
      >
        <div className="card-body gap-2 p-5">
          <span className="badge badge-ghost badge-sm w-fit">
            No monthly spend entered
          </span>
          <h2 className="text-base sm:text-lg font-bold">
            Add request volume to estimate real savings
          </h2>
          <p className="text-sm text-base-content/75">
            This report was saved with zero monthly requests or zero tokens, so
            there is no spend to optimize yet.
          </p>
        </div>
      </section>
    );
  }

  if (savingsBand === "high") {
    const hasCommitted = committedCapacity.monthlySavings >= 1;
    const discountPct = Math.round(committedCapacity.discountRate * 100);

    return (
      <section
        aria-label="High-savings recommendation"
        className="card bg-primary/10 border border-primary/35 shadow-sm"
      >
        <div className="card-body gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-primary font-semibold">
              High savings · &gt; $1,000/mo
            </span>
            <span className="text-xs font-medium text-base-content/75">
              Self-serve + Meterline committed capacity
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold">
              {formatUsd(monthlySavings)}/month ({formatUsd(annualSavings)}/year)
              in self-serve savings
              {hasCommitted
                ? ` — plus ${formatUsd(committedCapacity.monthlySavings)}/month with Meterline`
                : ""}
            </h2>
            <p className="text-sm text-base-content/85 leading-relaxed">
              Start with the model, caching, and batch changes below. On your
              remaining{" "}
              <span className="font-semibold">
                {formatUsd(optimisedMonthly)}/month
              </span>{" "}
              spend, Meterline can layer a flat {discountPct}% committed-capacity
              discount ({formatUsd(committedCapacity.annualSavings)}/year extra)
              without changing your API workflow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a href="#lead-capture" className="btn btn-primary meterline-cta">
              Talk to Meterline about committed capacity
            </a>
            <span className="text-xs text-base-content/70">
              15-minute review · no commitment required
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (savingsBand === "efficient") {
    const hasCommitted = committedCapacity.monthlySavings >= 50;

    return (
      <section
        aria-label="Already efficient notice"
        className="card bg-success/10 border border-success/35 shadow-sm"
      >
        <div className="card-body gap-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-success badge-soft font-semibold">
              Already efficient
            </span>
            <span className="text-xs text-base-content/70">
              Under $50/mo in self-serve savings
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold">
              You&apos;re already running a lean LLM setup.
            </h2>
            <p className="text-sm text-base-content/85 leading-relaxed">
              At today&apos;s official list prices, switching models or adding
              caching/batch would save only{" "}
              <span className="font-semibold">
                {formatUsd(monthlySavings)}/month
              </span>
              . We won&apos;t manufacture savings that aren&apos;t there — your
              current setup is already well-matched for this workload.
              {hasCommitted
                ? ` If you want a discount on your ${formatUsd(optimisedMonthly)}/month baseline without switching models, Meterline's flat 20% committed capacity could still save ${formatUsd(committedCapacity.monthlySavings)}/month.`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a href="#lead-capture" className="btn btn-outline btn-sm">
              Tell me when model prices drop
            </a>
            <span className="text-xs text-base-content/70">
              Only notified when a newer or cheaper model beats your current
              setup.
            </span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Next steps"
      className="card bg-base-100 border border-base-300 shadow-sm"
    >
      <div className="card-body flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="badge badge-info badge-soft badge-sm font-medium">
              Actionable savings
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold">
            {formatUsd(monthlySavings)}/month ready to cut via self-serve levers
          </h2>
          <p className="text-sm text-base-content/75">
            Review the lever chart and line-by-line trade-offs below, or email
            yourself this report to share with your team.
          </p>
        </div>
        <a
          href="#lead-capture"
          className="btn btn-outline btn-sm shrink-0"
        >
          Email report &amp; price alerts
        </a>
      </div>
    </section>
  );
}
