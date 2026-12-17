import { describe, expect, it } from "vitest";
import { calculate } from "@/lib/engine/calculate";
import { classifySavingsBand } from "@/lib/engine/summary";

describe("report summary and savings bands", () => {
  it("returns $0 savings and the 'efficient' band for an already-optimal workload", () => {
    const report = calculate({
      lines: [
        {
          label: "Lean ticket classifier",
          modelId: "ministral-3b-latest",
          requestsPerMonth: 50_000,
          avgInputTokens: 400,
          avgOutputTokens: 40,
          taskType: "classification",
          qualityRequirement: "cheapest",
          cachedPrefixShare: 0,
          batchableShare: 0,
        },
      ],
    });

    expect(report.monthlySavings).toBe(0);
    expect(report.annualSavings).toBe(0);
    expect(report.savingsPercent).toBe(0);
    expect(report.leverTotals).toEqual({
      downgrade: 0,
      routing: 0,
      caching: 0,
      batch: 0,
    });
    expect(report.savingsBand).toBe("efficient");
  });

  it("classifies small real savings under $50/mo as 'efficient' without inflating them", () => {
    const report = calculate({
      lines: [
        {
          label: "Low-volume internal helper",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 2_000,
          avgInputTokens: 1_000,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachedPrefixShare: 0,
          batchableShare: 0,
        },
      ],
    });

    // Baseline: 2M*$2 + 0.6M*$10 = $10/mo -> savings must be < $10/mo (< $50)
    expect(report.monthlySavings).toBeGreaterThan(0);
    expect(report.monthlySavings).toBeLessThan(50);
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
    expect(report.savingsBand).toBe("efficient");
  });

  it("classifies exact band boundaries accurately ($50 and $1,000)", () => {
    expect(classifySavingsBand(0)).toBe("efficient");
    expect(classifySavingsBand(49.99)).toBe("efficient");
    expect(classifySavingsBand(50)).toBe("normal");
    expect(classifySavingsBand(1_000)).toBe("normal");
    expect(classifySavingsBand(1_000.01)).toBe("high");
  });

  it("classifies large inefficient workloads (> $1,000/mo) as 'high' with accurate annual totals", () => {
    const report = calculate({
      lines: [
        {
          label: "High-volume flagship support bot",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 150_000,
          avgInputTokens: 1_500,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachedPrefixShare: 0.5,
          batchableShare: 0,
        },
      ],
    });

    expect(report.monthlySavings).toBeGreaterThan(1_000);
    expect(report.savingsBand).toBe("high");
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
    expect(report.savingsPercent).toBeCloseTo(
      (report.monthlySavings / report.currentMonthly) * 100,
      6,
    );
  });

  it("handles zero-spend workloads cleanly without NaN", () => {
    const report = calculate({
      lines: [
        {
          label: "Idle pipeline",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 0,
          avgInputTokens: 1_000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachedPrefixShare: 0,
          batchableShare: 0,
        },
      ],
    });

    expect(report.currentMonthly).toBe(0);
    expect(report.optimisedMonthly).toBe(0);
    expect(report.savingsPercent).toBe(0);
    expect(Number.isNaN(report.savingsPercent)).toBe(false);
    expect(report.savingsBand).toBe("efficient");
  });
});
