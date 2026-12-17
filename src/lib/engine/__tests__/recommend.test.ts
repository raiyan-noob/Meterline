import { describe, expect, it } from "vitest";
import { calculateLine } from "@/lib/engine/calculate";
import type { WorkloadLine } from "@/lib/intake/schema";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachedPrefixShare: 0.6,
    batchableShare: 0,
    ...overrides,
  };
}

describe("recommendations and plain reasons", () => {
  it("returns 3 sorted eligible model options including a same-provider choice when cheapest crosses providers", () => {
    const res = calculateLine(makeLine());

    expect(res.topOptions).toHaveLength(3);
    const ids = new Set(res.topOptions.map((o) => o.modelId));
    expect(ids.size).toBe(3);

    // Ordered by monthly cost ascending
    expect(res.topOptions[0].monthlyCost).toBeLessThanOrEqual(
      res.topOptions[1].monthlyCost,
    );
    expect(res.topOptions[1].monthlyCost).toBeLessThanOrEqual(
      res.topOptions[2].monthlyCost,
    );

    // Cheapest eligible is Mistral Small 4, and OpenAI (same provider) is surfaced as an alternative
    expect(res.topOptions[0].modelId).toBe("mistral-small-latest");
    expect(res.topOptions.some((o) => o.provider === "openai")).toBe(true);

    // Flags missing prompt caching on Mistral Small 4 since cachedPrefixShare > 0
    expect(res.topOptions[0].tradeoff).toContain("no prompt caching");

    for (const opt of res.topOptions) {
      expect(opt.sourceUrl).toMatch(/^https:\/\//);
      expect(opt.tradeoff.length).toBeGreaterThan(10);
    }
  });

  it("writes a single-sentence reason tailored to downgrade + caching + batch", () => {
    const res = calculateLine(
      makeLine({
        label: "Nightly ticket tagging",
        modelId: "claude-fable-5-2",
        requestsPerMonth: 200_000,
        avgInputTokens: 500,
        avgOutputTokens: 30,
        taskType: "classification",
        qualityRequirement: "good_enough",
        cachedPrefixShare: 0.5,
        batchableShare: 1.0,
      }),
    );

    expect(res.reason).toContain("Switching from Claude Fable 5.2");
    expect(res.reason).toContain("prompt caching");
    expect(res.reason).toContain("batch pricing");
    expect(res.reason).toMatch(/%.\s*$/);
  });

  it("writes a single-sentence reason for frontier routing + Off-Peak scheduling", () => {
    const res = calculateLine(
      makeLine({
        label: "Frontier code review",
        modelId: "deepseek-v4-pro",
        requestsPerMonth: 50_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 600,
        taskType: "code",
        qualityRequirement: "frontier",
        cachedPrefixShare: 0.5,
        batchableShare: 0.4,
      }),
    );

    expect(res.reason).toContain("Keeping DeepSeek V4 Pro");
    expect(res.reason).toContain("routing 15%");
    expect(res.reason).toContain("DeepSeek V4.1 Flash");
    expect(res.reason).toContain("Off-Peak scheduling");
  });

  it("writes an honest no-change reason when a workload is already optimal with no levers", () => {
    const res = calculateLine(
      makeLine({
        label: "Already lean",
        modelId: "ministral-3b-latest",
        requestsPerMonth: 10_000,
        avgInputTokens: 400,
        avgOutputTokens: 100,
        taskType: "classification",
        qualityRequirement: "cheapest",
        cachedPrefixShare: 0,
        batchableShare: 0,
      }),
    );

    expect(res.monthlySavings).toBe(0);
    expect(res.reason).toContain("already well-matched");
    expect(res.topOptions[0].modelId).toBe("ministral-3b-latest");
    expect(res.topOptions[0].tradeoff).toContain("Current model");
  });
});
