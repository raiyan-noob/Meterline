import { monthlyCost } from "@/lib/engine/cost";
import type { LeverResult, LineCost } from "@/lib/engine/types";
import type { WorkloadLine } from "@/lib/intake/schema";
import { eligibleModels, getModelTier } from "@/lib/pricing/tiers";
import type { ModelPrice, QualityTier } from "@/lib/types";

const TIER_RANK: Record<QualityTier, number> = {
  budget: 1,
  good: 2,
  frontier: 3,
};

/** Epsilon to ignore IEEE-754 floating-point noise when comparing monthly USD totals. */
const COST_EPSILON = 1e-9;

export interface DowngradeOutcome {
  model: ModelPrice;
  cost: LineCost;
  changed: boolean;
  lever: LeverResult;
}

/**
 * Pick the cheapest model whose quality tier for `line.taskType` satisfies
 * `line.qualityRequirement`, priced for this line's exact input/output token mix.
 * Never recommends a model that costs the same as or more than `currentModel`.
 */
export function applyDowngradeLever(
  line: WorkloadLine,
  currentModel: ModelPrice,
  baselineCost: LineCost,
): DowngradeOutcome {
  const candidates = eligibleModels(line.taskType, line.qualityRequirement).map(
    (model) => ({
      model,
      cost: monthlyCost(line, model),
      tier: getModelTier(line.taskType, model.id) ?? "budget",
    }),
  );

  // Sort by monthly cost ascending; break ties by preferring current model,
  // then same provider (lower migration friction), then higher quality tier.
  candidates.sort((a, b) => {
    const diff = a.cost.total - b.cost.total;
    if (Math.abs(diff) > COST_EPSILON) return diff;

    if (a.model.id === currentModel.id) return -1;
    if (b.model.id === currentModel.id) return 1;

    const aSameProvider = a.model.provider === currentModel.provider ? 0 : 1;
    const bSameProvider = b.model.provider === currentModel.provider ? 0 : 1;
    if (aSameProvider !== bSameProvider) return aSameProvider - bSameProvider;

    return TIER_RANK[b.tier] - TIER_RANK[a.tier];
  });

  const best = candidates[0];

  if (
    !best ||
    best.model.id === currentModel.id ||
    best.cost.total >= baselineCost.total - COST_EPSILON
  ) {
    const cheaperThanEligible =
      best !== undefined && best.cost.total > baselineCost.total + COST_EPSILON;

    return {
      model: currentModel,
      cost: baselineCost,
      changed: false,
      lever: {
        lever: "downgrade",
        applied: false,
        before: baselineCost.total,
        after: baselineCost.total,
        savings: 0,
        note: cheaperThanEligible
          ? `${currentModel.displayName} is already cheaper than all ${line.qualityRequirement} models for ${line.taskType}.`
          : `Already on the cheapest eligible model (${currentModel.displayName}) for ${line.taskType}.`,
      },
    };
  }

  const savings = baselineCost.total - best.cost.total;

  return {
    model: best.model,
    cost: best.cost,
    changed: true,
    lever: {
      lever: "downgrade",
      applied: true,
      before: baselineCost.total,
      after: best.cost.total,
      savings,
      note: `Switch from ${currentModel.displayName} to ${best.model.displayName} (${best.tier} tier for ${line.taskType}).`,
    },
  };
}
