import { describe, expect, it } from "vitest";
import { effectiveRates, monthlyCost } from "@/lib/engine/cost";
import type { WorkloadLine } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";

describe("baseline monthly cost", () => {
  it("matches hand-calculated input, output, and total for a flagship workload", () => {
    const astra = getModel("gpt-6.3-astra")!; // $8/M in, $40/M out
    const cost = monthlyCost(
      {
        requestsPerMonth: 40_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 250,
      },
      astra,
    );

    // Input: 40M tokens * $8/M = $320; Output: 10M tokens * $40/M = $400
    expect(cost.input).toBeCloseTo(320, 6);
    expect(cost.cachedInput).toBe(0);
    expect(cost.output).toBeCloseTo(400, 6);
    expect(cost.total).toBeCloseTo(720, 6);
  });

  it("matches hand-calculated cost for a high-volume classification workload", () => {
    const sonnet = getModel("claude-sonnet-5-5")!; // $2/M in, $10/M out
    const cost = monthlyCost(
      {
        requestsPerMonth: 200_000,
        avgInputTokens: 500,
        avgOutputTokens: 50,
      },
      sonnet,
    );

    // Input: 100M tokens * $2/M = $200; Output: 10M tokens * $10/M = $100
    expect(cost.input).toBeCloseTo(200, 6);
    expect(cost.cachedInput).toBe(0);
    expect(cost.output).toBeCloseTo(100, 6);
    expect(cost.total).toBeCloseTo(300, 6);
  });

  it("returns zero cost when requests or token counts are zero", () => {
    const carbon = getModel("gemini-4-carbon")!;

    expect(
      monthlyCost(
        { requestsPerMonth: 0, avgInputTokens: 2_000, avgOutputTokens: 500 },
        carbon,
      ),
    ).toEqual({ input: 0, cachedInput: 0, output: 0, total: 0 });

    expect(
      monthlyCost(
        { requestsPerMonth: 10_000, avgInputTokens: 0, avgOutputTokens: 0 },
        carbon,
      ),
    ).toEqual({ input: 0, cachedInput: 0, output: 0, total: 0 });
  });

  it("applies Claude Haiku 5.5 long-context pricing strictly above 100k input tokens", () => {
    const haiku = getModel("claude-haiku-5-5")!;

    // At 100,000 tokens: standard tier ($0.10/M in, $0.50/M out)
    expect(effectiveRates(haiku, 100_000).inputPerM).toBe(0.1);
    const atBoundary = monthlyCost(
      {
        requestsPerMonth: 1_000,
        avgInputTokens: 100_000,
        avgOutputTokens: 1_000,
      },
      haiku,
    );
    // 100M * $0.10/M = $10.00 in; 1M * $0.50/M = $0.50 out
    expect(atBoundary.input).toBeCloseTo(10, 6);
    expect(atBoundary.output).toBeCloseTo(0.5, 6);
    expect(atBoundary.total).toBeCloseTo(10.5, 6);

    // At 100,001 tokens: long-context tier ($0.50/M in, $2.50/M out)
    expect(effectiveRates(haiku, 100_001).inputPerM).toBe(0.5);
    const overBoundary = monthlyCost(
      {
        requestsPerMonth: 1_000,
        avgInputTokens: 100_001,
        avgOutputTokens: 1_000,
      },
      haiku,
    );
    // 100.001M * $0.50/M = $50.0005 in; 1M * $2.50/M = $2.50 out
    expect(overBoundary.input).toBeCloseTo(50.0005, 6);
    expect(overBoundary.output).toBeCloseTo(2.5, 6);
    expect(overBoundary.total).toBeCloseTo(52.5005, 6);
  });

  it("ignores cachedPrefixShare and batchableShare on the line when computing baseline", () => {
    const astra = getModel("gpt-6.3-astra")!;
    const line: WorkloadLine = {
      label: "Nightly summary",
      modelId: astra.id,
      requestsPerMonth: 10_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "summarisation",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.8,
      batchableShare: 1.0,
    };

    const baseline = monthlyCost(line, astra);
    // 20M * $8/M = $160 in; 5M * $40/M = $200 out -> $360 unoptimised baseline
    expect(baseline.cachedInput).toBe(0);
    expect(baseline.total).toBeCloseTo(360, 6);
  });
});
