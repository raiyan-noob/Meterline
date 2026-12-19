import type { LeverName, LineResult } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import type {
  Provider,
  QualityRequirement,
  QualityTier,
  TaskType,
} from "@/lib/types";

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI",
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification",
  summarisation: "Summarisation",
  code: "Code",
  rag: "RAG / Q&A",
  agentic: "Agentic",
};

const REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough",
  cheapest: "Cheapest",
};

const TIER_BADGE_CLASSES: Record<QualityTier, string> = {
  frontier: "badge-primary",
  good: "badge-info",
  budget: "badge-ghost",
};

const LEVER_LABELS: Record<LeverName, string> = {
  downgrade: "Model switch",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch / Off-Peak",
};

function formatInt(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

function LineCard({
  item,
  index,
}: {
  item: LineResult;
  index: number;
}) {
  const { line, currentModel, finalModel, routedSmallModel } = item;
  const switched = finalModel.id !== currentModel.id;
  const pct =
    item.baselineCost.total > 1e-9
      ? Math.round((item.monthlySavings / item.baselineCost.total) * 100)
      : 0;
  const appliedLevers = item.levers.filter(
    (lever) => lever.applied && lever.savings >= 0.01,
  );

  const recommendedTitle = switched
    ? finalModel.displayName
    : routedSmallModel
      ? `${finalModel.displayName} + ${routedSmallModel.displayName}`
      : `Keep ${finalModel.displayName}`;

  const recommendedSub = switched
    ? `${PROVIDER_LABELS[finalModel.provider]} · switch model`
    : routedSmallModel
      ? `${PROVIDER_LABELS[finalModel.provider]} · split easy traffic`
      : `${PROVIDER_LABELS[finalModel.provider]} · stay on current model`;

  return (
    <article
      aria-label={`Workload line ${index + 1}: ${line.label}`}
      className="card meterline-surface meterline-surface-hover border border-base-300/80 shadow-sm min-w-0"
    >
      <div className="card-body gap-5 p-4 sm:p-6 min-w-0">
        {/* Header & workload metadata */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-base-200 pb-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-neutral badge-sm font-mono">
                #{index + 1}
              </span>
              <h3 className="text-lg font-bold break-words">{line.label}</h3>
            </div>
            <p className="text-xs text-base-content/70">
              {formatInt(line.requestsPerMonth)} req/mo ·{" "}
              {formatInt(line.avgInputTokens)} in /{" "}
              {formatInt(line.avgOutputTokens)} out tokens ·{" "}
              {TASK_LABELS[line.taskType]} ·{" "}
              {REQUIREMENT_LABELS[line.qualityRequirement]}
            </p>
          </div>
          {pct > 0 ? (
            <span className="badge badge-success badge-soft font-mono font-semibold">
              -{pct}%
            </span>
          ) : (
            <span className="badge badge-ghost font-medium">
              Already optimal
            </span>
          )}
        </div>

        {/* Current -> Recommended -> Savings */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-box bg-base-200/70 p-3.5 space-y-1 transition-colors hover:bg-base-200">
            <p className="text-xs uppercase tracking-wide text-base-content/75 font-medium">
              Current setup
            </p>
            <p className="font-semibold leading-snug">
              {currentModel.displayName}
            </p>
            <p className="text-xs text-base-content/75">
              {PROVIDER_LABELS[currentModel.provider]}
            </p>
            <p className="font-mono text-lg font-bold pt-1">
              {formatUsd(item.baselineCost.total)}
              <span className="text-xs font-normal text-base-content/75">
                /mo
              </span>
            </p>
          </div>

          <div className="rounded-box bg-base-200/70 p-3.5 space-y-1 transition-colors hover:bg-base-200">
            <p className="text-xs uppercase tracking-wide text-base-content/75 font-medium">
              Recommendation
            </p>
            <p className="font-semibold leading-snug">{recommendedTitle}</p>
            <p className="text-xs text-base-content/75">{recommendedSub}</p>
            <p className="font-mono text-lg font-bold pt-1">
              {formatUsd(item.optimisedCost.total)}
              <span className="text-xs font-normal text-base-content/75">
                /mo
              </span>
            </p>
          </div>

          <div className="rounded-box bg-base-200/70 p-3.5 space-y-1 transition-colors hover:bg-base-200">
            <p className="text-xs uppercase tracking-wide text-base-content/75 font-medium">
              Estimated savings
            </p>
            <p
              className={`font-mono text-xl font-bold pt-0.5 ${
                item.monthlySavings >= 1 ? "text-success" : ""
              }`}
            >
              {formatUsd(item.monthlySavings)}
              <span className="text-xs font-normal text-base-content/75">
                /mo
              </span>
            </p>
            <p className="text-xs text-base-content/75">
              {formatUsd(item.annualSavings)} / year
            </p>
          </div>
        </div>

        {/* Plain-English reason & lever chips */}
        <div className="space-y-2.5">
          <p className="text-sm leading-relaxed text-base-content/90">
            {item.reason}
          </p>

          {appliedLevers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {appliedLevers.map((lever) => (
                <span
                  key={lever.lever}
                  title={lever.note}
                  className="badge badge-soft badge-success badge-sm font-mono"
                >
                  {LEVER_LABELS[lever.lever]}: -{formatUsd(lever.savings)}/mo
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Top-3 eligible model comparison table */}
        {item.topOptions.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold">
                Top {item.topOptions.length} eligible model options
              </h4>
              <span className="text-xs text-base-content/75">
                List rates for this token mix (before caching &amp; batch)
              </span>
            </div>

            <div className="overflow-x-auto rounded-box border border-base-200">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Tier</th>
                    <th scope="col" className="text-right">
                      Monthly cost
                    </th>
                    <th scope="col" className="text-right">
                      vs. current
                    </th>
                    <th scope="col">Trade-off</th>
                  </tr>
                </thead>
                <tbody>
                  {item.topOptions.map((option) => {
                    const isRecommended = option.modelId === finalModel.id;
                    const isCurrent = option.modelId === currentModel.id;
                    return (
                      <tr
                        key={option.modelId}
                        className={`transition-colors hover:bg-base-200/60 ${
                          isRecommended ? "bg-base-200/40" : ""
                        }`}
                      >
                        <td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <a
                              href={option.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium link link-hover"
                            >
                              {option.displayName}
                            </a>
                            {isRecommended && (
                              <span className="badge badge-success badge-soft badge-xs">
                                Pick
                              </span>
                            )}
                            {isCurrent && (
                              <span className="badge badge-neutral badge-soft badge-xs">
                                Current
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-base-content/75">
                            {PROVIDER_LABELS[option.provider]}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge badge-soft badge-xs capitalize ${TIER_BADGE_CLASSES[option.tier]}`}
                          >
                            {option.tier}
                          </span>
                        </td>
                        <td className="text-right font-mono whitespace-nowrap">
                          {formatUsd(option.monthlyCost)}
                        </td>
                        <td className="text-right font-mono whitespace-nowrap">
                          {option.monthlySavings >= 0.01 ? (
                            <span className="text-success">
                              -{formatUsd(option.monthlySavings)}
                            </span>
                          ) : (
                            <span className="text-base-content/75">$0</span>
                          )}
                        </td>
                        <td className="text-xs text-base-content/80 min-w-48">
                          {option.tradeoff}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

interface LineBreakdownProps {
  lines: readonly LineResult[];
}

export function LineBreakdown({ lines }: LineBreakdownProps) {
  if (lines.length === 0) {
    return (
      <section
        aria-label="Per-line workload breakdown"
        className="card bg-base-100 border border-base-300 shadow-sm"
      >
        <div className="card-body p-6 text-center text-sm text-base-content/75">
          No workload lines were included in this report.
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Per-line workload breakdown" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Line-by-line breakdown</h2>
        <span className="text-xs text-base-content/75">
          {lines.length} {lines.length === 1 ? "pipeline" : "pipelines"} analyzed
        </span>
      </div>

      <div className="space-y-5">
        {lines.map((item, index) => (
          <LineCard
            key={`${item.line.label}-${item.currentModel.id}-${index}`}
            item={item}
            index={index}
          />
        ))}
      </div>
    </section>
  );
}
