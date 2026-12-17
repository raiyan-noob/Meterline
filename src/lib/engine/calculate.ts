import { monthlyCost } from "@/lib/engine/cost";
import { applyBatchLever } from "@/lib/engine/levers/batch";
import { applyCachingLever } from "@/lib/engine/levers/caching";
import { applyDowngradeLever } from "@/lib/engine/levers/downgrade";
import { applyRoutingLever } from "@/lib/engine/levers/routing";
import { buildLineReason, buildTopOptions } from "@/lib/engine/recommend";
import type {
  CommittedCapacityResult,
  LeverResult,
  LeverTotals,
  LineResult,
  ReportResult,
  SavingsBand,
} from "@/lib/engine/types";
import type { Workload, WorkloadLine } from "@/lib/intake/schema";
import {
  getModel,
  METERLINE_COMMITTED_DISCOUNT,
  PRICING_VERSION,
} from "@/lib/pricing/catalog";

/** Bump whenever engine math, lever order, or assumptions change. */
export const ENGINE_VERSION = "1.0.0";

const EFFICIENT_THRESHOLD_MONTHLY = 50;
const HIGH_SAVINGS_THRESHOLD_MONTHLY = 1_000;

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

function classifySavingsBand(monthlySavings: number): SavingsBand {
  if (monthlySavings < EFFICIENT_THRESHOLD_MONTHLY) return "efficient";
  if (monthlySavings > HIGH_SAVINGS_THRESHOLD_MONTHLY) return "high";
  return "normal";
}

/**
 * Calculate baseline, sequential self-serve lever savings (downgrade -> routing
 * -> caching -> batch), and Meterline committed-capacity add-on for one line.
 */
export function calculateLine(line: WorkloadLine): LineResult {
  const currentModel = getModel(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID "${line.modelId}" in workload line "${line.label}"`);
  }

  const baselineCost = monthlyCost(line, currentModel);

  // 1. Model downgrade (changes the active price sheet for all downstream levers)
  const downgrade = applyDowngradeLever(line, currentModel, baselineCost);
  const finalModel = downgrade.model;

  // 2. Easy-request routing (only runs if downgrade did NOT replace the model)
  const routing = applyRoutingLever(
    line,
    finalModel,
    downgrade.cost,
    downgrade.changed,
  );

  // 3. Prompt caching (priced strictly on the final active model(s))
  const activeRouting =
    routing.routedSmallModel && routing.routedShare > 0
      ? { smallModel: routing.routedSmallModel, share: routing.routedShare }
      : null;
  const caching = applyCachingLever(
    line,
    finalModel,
    routing.cost,
    activeRouting,
  );

  // 4. Batch / off-peak pricing (applied to remaining deferrable traffic)
  const batch = applyBatchLever(line, finalModel, caching.cost);

  const optimisedCost = batch.cost;
  const levers: readonly LeverResult[] = [
    downgrade.lever,
    routing.lever,
    caching.lever,
    batch.lever,
  ];
  const monthlySavings = baselineCost.total - optimisedCost.total;

  return {
    line,
    currentModel,
    finalModel,
    routedSmallModel: routing.routedSmallModel,
    baselineCost,
    optimisedCost,
    levers,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    committedCapacity: calculateCommittedCapacity(optimisedCost.total),
    topOptions: buildTopOptions(line, currentModel, finalModel, baselineCost),
    reason: buildLineReason(
      line,
      currentModel,
      finalModel,
      routing.routedSmallModel,
      baselineCost,
      optimisedCost,
      levers,
    ),
  };
}

/**
 * Pure deterministic cost engine entry point. Runs identically on the client
 * (instant preview) and server (authoritative recompute when saving reports).
 */
export function calculate(workload: Workload): ReportResult {
  const lines = workload.lines.map(calculateLine);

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
    pricingVersion: PRICING_VERSION,
    engineVersion: ENGINE_VERSION,
  };
}
