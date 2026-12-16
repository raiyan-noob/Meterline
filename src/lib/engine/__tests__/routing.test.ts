import { describe, expect, it } from "vitest";
import { monthlyCost } from "@/lib/engine/cost";
import {
  applyRoutingLever,
  ROUTING_RATIONALE,
  ROUTING_SPLIT,
} from "@/lib/engine/levers/routing";
import type { WorkloadLine } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";
import { TASK_TYPES } from "@/lib/types";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    label: "Frontier coding assistant",
    modelId: "deepseek-v4-pro",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "code",
    qualityRequirement: "frontier",
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe("routing lever", () => {
  it("routes the documented easy-request share to the provider's small model when not downgraded", () => {
    const pro = getModel("deepseek-v4-pro")!; // $1.32/M in, $3.96/M out
    const flash = getModel("deepseek-flash")!; // $0.30/M in, $1.20/M out
    const line = makeLine({ modelId: pro.id, taskType: "code" });

    // Baseline on pro: 100M * 1.32 / 1M = $132 in; 50M * 3.96 / 1M = $198 out -> $330
    // Full on flash:   100M * 0.30 / 1M = $30 in;  50M * 1.20 / 1M = $60 out  -> $90
    // Code split = 15%: 0.85 * $330 + 0.15 * $90 = $280.50 + $13.50 = $294.00 (saves $36.00)
    const baseline = monthlyCost(line, pro);
    const res = applyRoutingLever(line, pro, baseline, false);

    expect(res.lever.applied).toBe(true);
    expect(res.routedSmallModel?.id).toBe(flash.id);
    expect(res.routedShare).toBe(0.15);
    expect(res.cost.total).toBeCloseTo(294, 6);
    expect(res.lever.before).toBeCloseTo(330, 6);
    expect(res.lever.after).toBeCloseTo(294, 6);
    expect(res.lever.savings).toBeCloseTo(36, 6);
  });

  it("skips routing when the downgrade lever already replaced the model", () => {
    const sol = getModel("gpt-6.2-sol")!;
    const line = makeLine({ modelId: sol.id, taskType: "chat" });
    const cost = monthlyCost(line, sol);

    const res = applyRoutingLever(line, sol, cost, true);
    expect(res.lever.applied).toBe(false);
    expect(res.routedSmallModel).toBeNull();
    expect(res.routedShare).toBe(0);
    expect(res.lever.savings).toBe(0);
    expect(res.cost).toEqual(cost);
  });

  it("skips routing when the active model is already the provider's small model", () => {
    const luna = getModel("gpt-6-luna")!;
    const line = makeLine({ modelId: luna.id, taskType: "classification" });
    const cost = monthlyCost(line, luna);

    const res = applyRoutingLever(line, luna, cost, false);
    expect(res.lever.applied).toBe(false);
    expect(res.routedSmallModel).toBeNull();
    expect(res.lever.savings).toBe(0);
    expect(res.cost).toEqual(cost);
  });

  it("skips routing on zero-volume workloads", () => {
    const astra = getModel("gpt-6.3-astra")!;
    const line = makeLine({
      modelId: astra.id,
      requestsPerMonth: 0,
      taskType: "chat",
    });
    const cost = monthlyCost(line, astra);

    const res = applyRoutingLever(line, astra, cost, false);
    expect(res.lever.applied).toBe(false);
    expect(res.routedSmallModel).toBeNull();
    expect(res.lever.savings).toBe(0);
  });

  it("documents a valid split in (0, 1) and non-empty rationale for every task type", () => {
    for (const task of TASK_TYPES) {
      expect(ROUTING_SPLIT[task]).toBeGreaterThan(0);
      expect(ROUTING_SPLIT[task]).toBeLessThan(1);
      expect(ROUTING_RATIONALE[task].trim().length).toBeGreaterThan(10);
    }
  });
});
