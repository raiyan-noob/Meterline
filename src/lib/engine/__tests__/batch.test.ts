import { describe, expect, it } from "vitest";
import { monthlyCost } from "@/lib/engine/cost";
import {
  applyBatchLever,
  BATCH_STACKS_WITH_CACHING,
} from "@/lib/engine/levers/batch";
import { applyCachingLever } from "@/lib/engine/levers/caching";
import type { WorkloadLine } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";
import { PROVIDERS } from "@/lib/types";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    label: "Nightly ticket tagging",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 200,
    taskType: "classification",
    qualityRequirement: "good_enough",
    cachedPrefixShare: 0,
    batchableShare: 0.5,
    ...overrides,
  };
}

describe("batch pricing lever", () => {
  it("applies the batch discount strictly to the deferrable share", () => {
    const sol = getModel("gpt-6.2-sol")!; // 50% batch discount
    const line = makeLine({ modelId: sol.id, batchableShare: 0.5 });
    const before = monthlyCost(line, sol); // $200 in + $200 out = $400

    const res = applyBatchLever(line, sol, before);

    // 50% batch discount on 50% of traffic = 25% reduction -> $300 (saves $100)
    expect(res.lever.applied).toBe(true);
    expect(res.cost.total).toBeCloseTo(300, 6);
    expect(res.lever.before).toBeCloseTo(400, 6);
    expect(res.lever.after).toBeCloseTo(300, 6);
    expect(res.lever.savings).toBeCloseTo(100, 6);
  });

  it("returns zero savings when the provider has no text batch discount (Together AI)", () => {
    const kimi = getModel("moonshotai/Kimi-K3.1-Pro")!; // batchDiscount = null
    const line = makeLine({ modelId: kimi.id, batchableShare: 1.0 });
    const before = monthlyCost(line, kimi);

    const res = applyBatchLever(line, kimi, before);

    expect(res.lever.applied).toBe(false);
    expect(res.lever.savings).toBe(0);
    expect(res.cost).toEqual(before);
  });

  it("stacks batch with cached input for providers whose docs confirm stacking (OpenAI)", () => {
    const sol = getModel("gpt-6.2-sol")!;
    const line = makeLine({
      modelId: sol.id,
      cachedPrefixShare: 0.6,
      batchableShare: 1.0,
    });
    const baseline = monthlyCost(line, sol);
    const cached = applyCachingLever(line, sol, baseline);
    // After caching: $80 in + $6 cached + $200 out = $286
    expect(cached.cost.total).toBeCloseTo(286, 6);

    const batched = applyBatchLever(line, sol, cached.cost);
    // 50% off all three -> $40 in + $3 cached + $100 out = $143 (saves $143)
    expect(batched.lever.applied).toBe(true);
    expect(batched.cost.input).toBeCloseTo(40, 6);
    expect(batched.cost.cachedInput).toBeCloseTo(3, 6);
    expect(batched.cost.output).toBeCloseTo(100, 6);
    expect(batched.cost.total).toBeCloseTo(143, 6);
    expect(batched.lever.savings).toBeCloseTo(143, 6);
  });

  it("does not double-discount cached input on providers without confirmed stacking (Mistral)", () => {
    const large = getModel("mistral-large-latest")!; // $0.70 in, $0.07 cached, $2.10 out, 50% batch
    const line = makeLine({
      modelId: large.id,
      cachedPrefixShare: 0.5,
      batchableShare: 1.0,
    });
    const baseline = monthlyCost(line, large); // $70 in + $42 out = $112
    const cached = applyCachingLever(line, large, baseline);
    // After caching: $35 in + $3.50 cached + $42 out = $80.50
    expect(cached.cost.total).toBeCloseTo(80.5, 6);

    const batched = applyBatchLever(line, large, cached.cost);
    // Conservative non-stacking: 50% off uncached $35 ($17.50) & output $42 ($21), cached stays $3.50 -> $42.00
    expect(batched.lever.applied).toBe(true);
    expect(batched.cost.input).toBeCloseTo(17.5, 6);
    expect(batched.cost.cachedInput).toBeCloseTo(3.5, 6);
    expect(batched.cost.output).toBeCloseTo(21, 6);
    expect(batched.cost.total).toBeCloseTo(42, 6);
    expect(batched.lever.savings).toBeCloseTo(38.5, 6);
  });

  it("skips when batchableShare is 0 and notes Off-Peak scheduling for DeepSeek", () => {
    const flash = getModel("deepseek-flash")!;

    const syncLine = makeLine({ modelId: flash.id, batchableShare: 0 });
    const syncRes = applyBatchLever(syncLine, flash, monthlyCost(syncLine, flash));
    expect(syncRes.lever.applied).toBe(false);
    expect(syncRes.lever.savings).toBe(0);

    const asyncLine = makeLine({ modelId: flash.id, batchableShare: 1.0 });
    const asyncRes = applyBatchLever(
      asyncLine,
      flash,
      monthlyCost(asyncLine, flash),
    );
    expect(asyncRes.lever.applied).toBe(true);
    expect(asyncRes.lever.note).toContain("Off-Peak");

    for (const provider of PROVIDERS) {
      expect(typeof BATCH_STACKS_WITH_CACHING[provider]).toBe("boolean");
    }
  });
});
