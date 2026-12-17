import type { LeverResult, LineCost } from "@/lib/engine/types";
import type { WorkloadLine } from "@/lib/intake/schema";
import type { ModelPrice, Provider } from "@/lib/types";

const COST_EPSILON = 1e-9;

/**
 * Whether a provider's batch (or off-peak) discount also stacks on top of
 * prompt-cached input tokens (verified against official docs in PRICING_SOURCES.md):
 * - openai: yes — official Batch pricing halves cached-input rates too.
 * - anthropic: yes — docs explicitly state prompt caching stacks with Message Batches.
 * - google: yes — Gemini Batch tables halve context-caching read rates too.
 * - deepseek: yes — Off-Peak halves both cache-hit and cache-miss input rates.
 * - mistral: conservative false — batch docs do not confirm stacking with prompt cache;
 *   we discount only uncached input and output on the batchable share.
 * - together: false — Together text chat models receive 0% batch discount.
 */
export const BATCH_STACKS_WITH_CACHING: Record<Provider, boolean> = {
  openai: true,
  anthropic: true,
  google: true,
  deepseek: true,
  mistral: false,
  together: false,
};

export interface BatchOutcome {
  cost: LineCost;
  lever: LeverResult;
}

/**
 * Apply asynchronous batch (or DeepSeek off-peak) discount strictly to the
 * `line.batchableShare` fraction of running post-caching cost.
 */
export function applyBatchLever(
  line: WorkloadLine,
  finalModel: ModelPrice,
  currentCost: LineCost,
): BatchOutcome {
  const share = Math.min(Math.max(line.batchableShare, 0), 1);

  if (share <= 0) {
    return {
      cost: currentCost,
      lever: {
        lever: "batch",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: "Skipped: no traffic marked as able to wait up to 24 hours.",
      },
    };
  }

  const discount = finalModel.batchDiscount;
  if (discount === null || discount <= 0) {
    return {
      cost: currentCost,
      lever: {
        lever: "batch",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: `Skipped: ${finalModel.displayName} does not offer a batch price discount for text models.`,
      },
    };
  }

  const stacksWithCaching = BATCH_STACKS_WITH_CACHING[finalModel.provider];
  const factor = 1 - share * discount;

  const afterCost: LineCost = {
    input: currentCost.input * factor,
    cachedInput: stacksWithCaching
      ? currentCost.cachedInput * factor
      : currentCost.cachedInput,
    output: currentCost.output * factor,
    total: 0,
  };
  afterCost.total = afterCost.input + afterCost.cachedInput + afterCost.output;

  const savings = currentCost.total - afterCost.total;
  if (savings <= COST_EPSILON) {
    return {
      cost: currentCost,
      lever: {
        lever: "batch",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: "Skipped: workload cost is already $0.",
      },
    };
  }

  const sharePct = Math.round(share * 100);
  const discountPct = Math.round(discount * 100);
  const mechanism =
    finalModel.provider === "deepseek"
      ? `DeepSeek's ${discountPct}% Off-Peak window`
      : `the ${discountPct}% Batch API discount`;
  const stackNote =
    !stacksWithCaching && currentCost.cachedInput > COST_EPSILON
      ? " (applied to uncached input and output only; cached tokens not double-discounted)"
      : "";

  return {
    cost: afterCost,
    lever: {
      lever: "batch",
      applied: true,
      before: currentCost.total,
      after: afterCost.total,
      savings,
      note: `Move ${sharePct}% of deferrable traffic to ${mechanism} on ${finalModel.displayName}${stackNote}.`,
    },
  };
}
