import { effectiveRates, monthlyCost } from "@/lib/engine/cost";
import type { LeverResult, LineCost } from "@/lib/engine/types";
import type { WorkloadLine } from "@/lib/intake/schema";
import type { ModelPrice } from "@/lib/types";

const COST_EPSILON = 1e-9;

/**
 * When a provider bills a cache-write premium (e.g. Anthropic 5m TTL at 1.25x),
 * assume 1 write followed by 9 cache reads per TTL window (see PRICING_SOURCES.md).
 */
export const CACHE_WRITE_AMORTISATION_REQUESTS = 10;

/**
 * Minimum monthly requests required to credit prompt-cache hits. Below ~33 req/day,
 * short TTL caches typically expire between requests before reuse occurs.
 */
export const MIN_REQUESTS_FOR_CACHING = 1_000;

export interface ActiveRoutingSplit {
  smallModel: ModelPrice;
  share: number;
}

export interface CachingOutcome {
  cost: LineCost;
  lever: LeverResult;
}

/**
 * Effective USD per 1M cached input tokens, blending any separate cache-write
 * surcharge over `CACHE_WRITE_AMORTISATION_REQUESTS` requests per TTL window.
 * Returns null if the model does not support prompt caching.
 */
export function effectiveCachedInputRate(
  model: ModelPrice,
  avgInputTokens: number,
): number | null {
  const rates = effectiveRates(model, avgInputTokens);
  if (rates.cachedInputPerM === null) return null;

  if (rates.cacheWritePerM !== null) {
    return (
      (rates.cacheWritePerM +
        (CACHE_WRITE_AMORTISATION_REQUESTS - 1) * rates.cachedInputPerM) /
      CACHE_WRITE_AMORTISATION_REQUESTS
    );
  }

  return rates.cachedInputPerM;
}

function addCosts(a: LineCost, b: LineCost): LineCost {
  const input = a.input + b.input;
  const cachedInput = a.cachedInput + b.cachedInput;
  const output = a.output + b.output;
  return { input, cachedInput, output, total: input + cachedInput + output };
}

/**
 * Apply prompt caching savings to the running cost using the *final* active model(s),
 * never a model replaced by the downgrade lever.
 */
export function applyCachingLever(
  line: WorkloadLine,
  finalModel: ModelPrice,
  currentCost: LineCost,
  routing: ActiveRoutingSplit | null = null,
): CachingOutcome {
  if (line.cachedPrefixShare <= 0) {
    return {
      cost: currentCost,
      lever: {
        lever: "caching",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: "Skipped: no repeated input prefix specified.",
      },
    };
  }

  if (line.requestsPerMonth < MIN_REQUESTS_FOR_CACHING) {
    return {
      cost: currentCost,
      lever: {
        lever: "caching",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: `Skipped: under ${MIN_REQUESTS_FOR_CACHING.toLocaleString("en-US")} requests/month is too sparse for reliable cache hits within provider TTLs.`,
      },
    };
  }

  const primaryRate = effectiveCachedInputRate(finalModel, line.avgInputTokens);
  const smallRate = routing
    ? effectiveCachedInputRate(routing.smallModel, line.avgInputTokens)
    : null;

  if (primaryRate === null && smallRate === null) {
    return {
      cost: currentCost,
      lever: {
        lever: "caching",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: `Skipped: ${finalModel.displayName} does not offer prompt caching.`,
      },
    };
  }

  const routedShare = routing ? routing.share : 0;
  const primaryShare = 1 - routedShare;

  const primaryCost = monthlyCost(line, finalModel, {
    cachedPrefixShare: primaryRate !== null ? line.cachedPrefixShare : 0,
    cachedInputPerMOverride: primaryRate ?? undefined,
    multiplier: primaryShare,
  });

  const smallCost: LineCost =
    routing && routedShare > 0
      ? monthlyCost(line, routing.smallModel, {
          cachedPrefixShare: smallRate !== null ? line.cachedPrefixShare : 0,
          cachedInputPerMOverride: smallRate ?? undefined,
          multiplier: routedShare,
        })
      : { input: 0, cachedInput: 0, output: 0, total: 0 };

  const afterCost = addCosts(primaryCost, smallCost);

  if (afterCost.total >= currentCost.total - COST_EPSILON) {
    return {
      cost: currentCost,
      lever: {
        lever: "caching",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: `Skipped: prompt caching does not lower cost on ${finalModel.displayName}.`,
      },
    };
  }

  const savings = currentCost.total - afterCost.total;
  const pct = Math.round(line.cachedPrefixShare * 100);
  const hasWriteFee =
    effectiveRates(finalModel, line.avgInputTokens).cacheWritePerM !== null ||
    (routing !== null &&
      effectiveRates(routing.smallModel, line.avgInputTokens).cacheWritePerM !==
        null);

  const amortNote = hasWriteFee
    ? ` (write fee amortised over ${CACHE_WRITE_AMORTISATION_REQUESTS} requests per TTL window)`
    : "";

  return {
    cost: afterCost,
    lever: {
      lever: "caching",
      applied: true,
      before: currentCost.total,
      after: afterCost.total,
      savings,
      note: `Cache ${pct}% repeated input prefix on ${finalModel.displayName}${amortNote}.`,
    },
  };
}
