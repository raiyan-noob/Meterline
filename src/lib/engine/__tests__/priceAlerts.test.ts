import { describe, expect, it } from "vitest";
import { calculate } from "@/lib/engine/calculate";
import { evaluatePriceChange } from "@/lib/engine/priceAlerts";
import type { Workload } from "@/lib/intake/schema";

const SAMPLE_WORKLOAD: Workload = {
  lines: [
    {
      label: "Support chat",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.5,
      batchableShare: 0,
    },
  ],
};

describe("evaluatePriceChange", () => {
  it("does not notify when pricingVersion is unchanged and forceCompare is false", () => {
    const current = calculate(SAMPLE_WORKLOAD);
    const res = evaluatePriceChange({
      workload: SAMPLE_WORKLOAD,
      result: current,
      pricingVersion: current.pricingVersion,
    });

    expect(res.shouldNotify).toBe(false);
    expect(res.monthlySavingsDelta).toBeCloseTo(0, 6);
  });

  it("notifies when pricingVersion changes and optimised spend drops materially", () => {
    const current = calculate(SAMPLE_WORKLOAD);
    const staleResult = {
      ...current,
      optimisedMonthly: current.optimisedMonthly + 120,
      monthlySavings: Math.max(0, current.monthlySavings - 120),
    };

    const res = evaluatePriceChange({
      workload: SAMPLE_WORKLOAD,
      result: staleResult,
      pricingVersion: "2026-11-01",
    });

    expect(res.shouldNotify).toBe(true);
    expect(res.monthlySavingsDelta).toBeCloseTo(120, 2);
    expect(res.annualSavingsDelta).toBeCloseTo(1440, 2);
  });

  it("skips notification when pricingVersion changed but savings delta is trivial (< $5 and < 5%)", () => {
    const current = calculate(SAMPLE_WORKLOAD);
    const barelyChanged = {
      ...current,
      optimisedMonthly: current.optimisedMonthly + 0.25,
      monthlySavings: Math.max(0, current.monthlySavings - 0.25),
    };

    const res = evaluatePriceChange({
      workload: SAMPLE_WORKLOAD,
      result: barelyChanged,
      pricingVersion: "2026-11-01",
    });

    expect(res.shouldNotify).toBe(false);
  });
});
