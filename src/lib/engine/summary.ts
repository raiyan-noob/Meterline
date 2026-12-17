import type {
  CommittedCapacityResult,
  LeverTotals,
  LineResult,
  ReportResult,
  SavingsBand,
} from "@/lib/engine/types";
import { METERLINE_COMMITTED_DISCOUNT } from "@/lib/pricing/catalog";

/** Monthly savings strictly under $50/mo trigger honest "already efficient" messaging. */
export const EFFICIENT_THRESHOLD_MONTHLY = 50;

/** Monthly savings strictly over $1,000/mo surface Meterline prominently. */
export const HIGH_SAVINGS_THRESHOLD_MONTHLY = 1_000;

/**
 * Meterline's committed-capacity discount (flat 20% off list price) applied on
 * top of remaining post-optimisation spend. Always reported separately from
 * self-serve lever savings so savings are never conflated or double-counted.
 */
export function calculateCommittedCapacity(
  remainingMonthly: number,
): CommittedCapacityResult {
  const safeRemaining = Math.max(0, remainingMonthly);
  const monthlySavings = safeRemaining * METERLINE_COMMITTED_DISCOUNT;
  const pct = Math.round(METERLINE_COMMITTED_DISCOUNT * 100);

  return {
    discountRate: METERLINE_COMMITTED_DISCOUNT,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    monthlyAfterDiscount: safeRemaining - monthlySavings,
    note: `Assumes Meterline's flat ${pct}% committed-capacity discount off list price on remaining monthly spend.`,
  };
}

export function classifySavingsBand(monthlySavings: number): SavingsBand {
  if (monthlySavings < EFFICIENT_THRESHOLD_MONTHLY) return "efficient";
  if (monthlySavings > HIGH_SAVINGS_THRESHOLD_MONTHLY) return "high";
  return "normal";
}

export interface ReportMetadata {
  pricingVersion: string;
  engineVersion: string;
}

/**
 * Aggregate per-line calculation results into report-level totals, annual
 * savings, per-lever totals, committed-capacity add-on, and savings band.
 */
export function summarizeReport(
  lines: readonly LineResult[],
  meta: ReportMetadata,
): ReportResult {
  const leverTotals: LeverTotals = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
  };

  let currentMonthly = 0;
  let optimisedMonthly = 0;

  for (const lineResult of lines) {
    currentMonthly += lineResult.baselineCost.total;
    optimisedMonthly += lineResult.optimisedCost.total;
    for (const lever of lineResult.levers) {
      leverTotals[lever.lever] += lever.savings;
    }
  }

  const monthlySavings = currentMonthly - optimisedMonthly;
  const savingsPercent =
    currentMonthly > 0 ? (monthlySavings / currentMonthly) * 100 : 0;

  return {
    lines,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPercent,
    leverTotals,
    committedCapacity: calculateCommittedCapacity(optimisedMonthly),
    savingsBand: classifySavingsBand(monthlySavings),
    pricingVersion: meta.pricingVersion,
    engineVersion: meta.engineVersion,
  };
}
