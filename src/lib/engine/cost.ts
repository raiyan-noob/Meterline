import type { LineCost } from "@/lib/engine/types";
import type { WorkloadLine } from "@/lib/intake/schema";
import type { ModelPrice } from "@/lib/types";

const TOKENS_PER_MILLION = 1_000_000;

export interface EffectiveRates {
  inputPerM: number;
  outputPerM: number;
  cachedInputPerM: number | null;
  cacheWritePerM: number | null;
}

export interface MonthlyCostOptions {
  /** Fraction of input tokens served from cache (0..1). Defaults to 0 (uncached baseline). */
  cachedPrefixShare?: number;
  /** Override per-1M cached input rate (e.g. write-amortised rate computed by the caching lever). */
  cachedInputPerMOverride?: number;
  /** Multiplicative factor applied to total cost (e.g. batch discount). Defaults to 1. */
  multiplier?: number;
}

/** Resolve the active per-1M rates, applying long-context step-up pricing when exceeded. */
export function effectiveRates(
  model: ModelPrice,
  avgInputTokens: number,
): EffectiveRates {
  if (model.longContext && avgInputTokens > model.longContext.thresholdTokens) {
    return {
      inputPerM: model.longContext.inputPerM,
      outputPerM: model.longContext.outputPerM,
      cachedInputPerM: model.longContext.cachedInputPerM,
      cacheWritePerM: model.longContext.cacheWritePerM,
    };
  }

  return {
    inputPerM: model.inputPerM,
    outputPerM: model.outputPerM,
    cachedInputPerM: model.cachedInputPerM,
    cacheWritePerM: model.cacheWritePerM,
  };
}

/**
 * Calculate monthly USD cost for one workload line on a given model.
 * With no `opts`, computes the unoptimised baseline: requests × (in·p_in + out·p_out) / 1M.
 */
export function monthlyCost(
  line: Pick<
    WorkloadLine,
    "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens"
  >,
  model: ModelPrice,
  opts: MonthlyCostOptions = {},
): LineCost {
  const rates = effectiveRates(model, line.avgInputTokens);
  const multiplier = opts.multiplier ?? 1;

  const totalInputTokens = line.requestsPerMonth * line.avgInputTokens;
  const totalOutputTokens = line.requestsPerMonth * line.avgOutputTokens;

  const cachedRate = opts.cachedInputPerMOverride ?? rates.cachedInputPerM;
  const cachedShare =
    cachedRate !== null && opts.cachedPrefixShare !== undefined
      ? Math.min(Math.max(opts.cachedPrefixShare, 0), 1)
      : 0;

  const uncachedInputTokens = totalInputTokens * (1 - cachedShare);
  const cachedInputTokens = totalInputTokens * cachedShare;

  const input =
    ((uncachedInputTokens * rates.inputPerM) / TOKENS_PER_MILLION) * multiplier;
  const cachedInput =
    cachedRate !== null
      ? ((cachedInputTokens * cachedRate) / TOKENS_PER_MILLION) * multiplier
      : 0;
  const output =
    ((totalOutputTokens * rates.outputPerM) / TOKENS_PER_MILLION) * multiplier;

  return {
    input,
    cachedInput,
    output,
    total: input + cachedInput + output,
  };
}
