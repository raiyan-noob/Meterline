import { monthlyCost } from "@/lib/engine/cost";
import { applyBatchLever } from "@/lib/engine/levers/batch";
import { applyCachingLever } from "@/lib/engine/levers/caching";
import { applyDowngradeLever } from "@/lib/engine/levers/downgrade";
import { applyRoutingLever } from "@/lib/engine/levers/routing";
import { buildLineReason, buildTopOptions } from "@/lib/engine/recommend";
import {
  calculateCommittedCapacity,
  summarizeReport,
} from "@/lib/engine/summary";
import type { LeverResult, LineResult, ReportResult } from "@/lib/engine/types";
import type { Workload, WorkloadLine } from "@/lib/intake/schema";
import { getModel, PRICING_VERSION } from "@/lib/pricing/catalog";

/** Bump whenever engine math, lever order, or assumptions change. */
export const ENGINE_VERSION = "1.0.0";

export { calculateCommittedCapacity };

/**
 * Calculate baseline, sequential self-serve lever savings (downgrade -> routing
 * -> caching -> batch), and Meterline committed-capacity add-on for one line.
 */
export function calculateLine(line: WorkloadLine): LineResult {
  const currentModel = getModel(line.modelId);
  if (!currentModel) {
    throw new Error(
      `Unknown model ID "${line.modelId}" in workload line "${line.label}"`,
    );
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
  return summarizeReport(lines, {
    pricingVersion: PRICING_VERSION,
    engineVersion: ENGINE_VERSION,
  });
}
