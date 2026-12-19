import { calculate } from "@/lib/engine/calculate";
import type { ReportResult } from "@/lib/engine/types";
import type { Workload } from "@/lib/intake/schema";

export interface SavedReportSnapshot {
  workload: Workload;
  result: ReportResult;
  pricingVersion: string;
}

export interface PriceChangeEvaluation {
  previousPricingVersion: string;
  currentPricingVersion: string;
  previousOptimisedMonthly: number;
  newOptimisedMonthly: number;
  previousMonthlySavings: number;
  newMonthlySavings: number;
  monthlySavingsDelta: number;
  annualSavingsDelta: number;
  recommendedModelChanged: boolean;
  shouldNotify: boolean;
  recomputed: ReportResult;
}

export interface PriceAlertThresholds {
  /** Minimum absolute monthly savings/spend shift in USD to trigger an email. */
  minMonthlyDeltaUsd?: number;
  /** Minimum relative shift in optimised monthly spend (0.05 = 5%). */
  minRelativeChange?: number;
  /** Evaluate deltas even if pricingVersion strings match (useful for testing/dry runs). */
  forceCompare?: boolean;
}

const DEFAULT_MIN_MONTHLY_DELTA_USD = 5;
const DEFAULT_MIN_RELATIVE_CHANGE = 0.05;

/**
 * Pure deterministic diff: re-runs a saved report's workload against the current
 * price catalog and decides whether the user's savings changed enough to email.
 */
export function evaluatePriceChange(
  saved: SavedReportSnapshot,
  thresholds: PriceAlertThresholds = {},
): PriceChangeEvaluation {
  const minMonthlyDeltaUsd =
    thresholds.minMonthlyDeltaUsd ?? DEFAULT_MIN_MONTHLY_DELTA_USD;
  const minRelativeChange =
    thresholds.minRelativeChange ?? DEFAULT_MIN_RELATIVE_CHANGE;

  const recomputed = calculate(saved.workload);

  const previousOptimisedMonthly = saved.result.optimisedMonthly;
  const newOptimisedMonthly = recomputed.optimisedMonthly;
  const previousMonthlySavings = saved.result.monthlySavings;
  const newMonthlySavings = recomputed.monthlySavings;

  const monthlySavingsDelta = newMonthlySavings - previousMonthlySavings;
  const annualSavingsDelta = monthlySavingsDelta * 12;

  const optimisedDelta = Math.abs(newOptimisedMonthly - previousOptimisedMonthly);
  const relativeOptimisedShift =
    previousOptimisedMonthly > 1e-9
      ? optimisedDelta / previousOptimisedMonthly
      : optimisedDelta > 0
        ? 1
        : 0;

  const recommendedModelChanged = recomputed.lines.some((line, index) => {
    const prev = saved.result.lines[index];
    return prev && prev.finalModel.id !== line.finalModel.id;
  });

  const versionChanged = recomputed.pricingVersion !== saved.pricingVersion;
  const materialChange =
    Math.abs(monthlySavingsDelta) >= minMonthlyDeltaUsd ||
    optimisedDelta >= minMonthlyDeltaUsd ||
    relativeOptimisedShift >= minRelativeChange ||
    recommendedModelChanged;

  const shouldNotify =
    (versionChanged || Boolean(thresholds.forceCompare)) && materialChange;

  return {
    previousPricingVersion: saved.pricingVersion,
    currentPricingVersion: recomputed.pricingVersion,
    previousOptimisedMonthly,
    newOptimisedMonthly,
    previousMonthlySavings,
    newMonthlySavings,
    monthlySavingsDelta,
    annualSavingsDelta,
    recommendedModelChanged,
    shouldNotify,
    recomputed,
  };
}
