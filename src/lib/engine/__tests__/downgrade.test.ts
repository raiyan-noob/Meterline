import { describe, expect, it } from "vitest";
import { monthlyCost } from "@/lib/engine/cost";
import { applyDowngradeLever } from "@/lib/engine/levers/downgrade";
import type { WorkloadLine } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";
import { getModelTier } from "@/lib/pricing/tiers";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    label: "Test workload",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 200,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe("downgrade lever", () => {
  it("picks the cheapest eligible model for the task type and token mix", () => {
    const astra = getModel("gpt-6.3-astra")!;
    // Input-heavy classification (good_enough): gpt-6-luna ($0.10/$0.50) beats Qwen3.5-9B ($0.17/$0.25)
    // and breaks the tie with claude-haiku-5-5 by staying on OpenAI.
    const inputHeavy = makeLine({
      modelId: astra.id,
      taskType: "classification",
      qualityRequirement: "good_enough",
      avgInputTokens: 1_000,
      avgOutputTokens: 20,
    });
    const inputRes = applyDowngradeLever(
      inputHeavy,
      astra,
      monthlyCost(inputHeavy, astra),
    );
    expect(inputRes.changed).toBe(true);
    expect(inputRes.model.id).toBe("gpt-6-luna");
    expect(inputRes.lever.applied).toBe(true);
    expect(inputRes.lever.savings).toBeCloseTo(
      inputRes.lever.before - inputRes.lever.after,
      6,
    );

    // Output-heavy classification (good_enough): Qwen3.5-9B ($0.17/$0.25) beats gpt-6-luna ($0.10/$0.50).
    const outputHeavy = makeLine({
      modelId: astra.id,
      taskType: "classification",
      qualityRequirement: "good_enough",
      avgInputTokens: 100,
      avgOutputTokens: 1_000,
    });
    const outputRes = applyDowngradeLever(
      outputHeavy,
      astra,
      monthlyCost(outputHeavy, astra),
    );
    expect(outputRes.changed).toBe(true);
    expect(outputRes.model.id).toBe("Qwen/Qwen3.5-9B");
  });

  it("strictly respects 'must stay frontier' and only recommends another frontier model", () => {
    const astra = getModel("gpt-6.3-astra")!;
    const line = makeLine({
      modelId: astra.id,
      taskType: "code",
      qualityRequirement: "frontier",
    });

    const res = applyDowngradeLever(line, astra, monthlyCost(line, astra));
    expect(res.changed).toBe(true);
    expect(getModelTier("code", res.model.id)).toBe("frontier");
    expect(res.model.id).toBe("deepseek-v4-pro");
  });

  it("keeps the current model when it is already the cheapest eligible option", () => {
    const deepseekPro = getModel("deepseek-v4-pro")!;
    const line = makeLine({
      modelId: deepseekPro.id,
      taskType: "code",
      qualityRequirement: "frontier",
    });
    const baseline = monthlyCost(line, deepseekPro);

    const res = applyDowngradeLever(line, deepseekPro, baseline);
    expect(res.changed).toBe(false);
    expect(res.model.id).toBe(deepseekPro.id);
    expect(res.lever.applied).toBe(false);
    expect(res.lever.savings).toBe(0);
    expect(res.cost.total).toBe(baseline.total);
  });

  it("never recommends a more expensive model even if current model is below the requested tier", () => {
    const ministral = getModel("ministral-3b-latest")!; // $0.10/$0.10 (budget on code)
    const line = makeLine({
      modelId: ministral.id,
      taskType: "code",
      qualityRequirement: "frontier",
    });
    const baseline = monthlyCost(line, ministral);

    const res = applyDowngradeLever(line, ministral, baseline);
    expect(res.changed).toBe(false);
    expect(res.model.id).toBe(ministral.id);
    expect(res.lever.savings).toBe(0);
    expect(res.cost.total).toBe(baseline.total);
  });

  it("does not downgrade a small model on code when 'good_enough' requires at least good tier", () => {
    const sonnet = getModel("claude-sonnet-5-5")!;
    const line = makeLine({
      modelId: sonnet.id,
      taskType: "code",
      qualityRequirement: "good_enough",
      avgInputTokens: 1_500,
      avgOutputTokens: 600,
    });

    const res = applyDowngradeLever(line, sonnet, monthlyCost(line, sonnet));
    expect(res.changed).toBe(true);
    expect(getModelTier("code", res.model.id)).not.toBe("budget");
    // Mistral Small 4 ($0.15/$0.60) is the cheapest "good" model for code
    expect(res.model.id).toBe("mistral-small-latest");
  });
});
