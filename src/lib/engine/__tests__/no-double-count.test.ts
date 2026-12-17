import { describe, expect, it } from "vitest";
import { calculate, calculateLine } from "@/lib/engine/calculate";
import type { Workload, WorkloadLine } from "@/lib/intake/schema";

const MULTI_LINE_WORKLOAD: Workload = {
  lines: [
    // 1. Flagship chat downgraded to Mistral Small 4 (no caching) -> downgrade + batch only
    {
      label: "Support bot",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 1_200,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.6,
      batchableShare: 0,
    },
    // 2. Flagship nightly ticket tagging -> downgrade to Haiku 5.5 + caching + 100% batch
    {
      label: "Nightly ticket tagging",
      modelId: "claude-fable-5-2",
      requestsPerMonth: 200_000,
      avgInputTokens: 500,
      avgOutputTokens: 30,
      taskType: "classification",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.5,
      batchableShare: 1.0,
    },
    // 3. Already cheapest frontier code model -> no downgrade, so routing + caching + Off-Peak batch all fire
    {
      label: "Frontier code review",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 600,
      taskType: "code",
      qualityRequirement: "frontier",
      cachedPrefixShare: 0.5,
      batchableShare: 0.4,
    },
    // 4. Open-weight frontier RAG on Together -> downgrades to DeepSeek V4 Pro + caching + batch
    {
      label: "Financial RAG",
      modelId: "moonshotai/Kimi-K3.1-Pro",
      requestsPerMonth: 30_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: "rag",
      qualityRequirement: "frontier",
      cachedPrefixShare: 0.7,
      batchableShare: 0.25,
    },
  ],
};

describe("no double-counting across levers", () => {
  it("chains levers strictly and sums lever savings to baseline minus final on every line and total report", () => {
    const report = calculate(MULTI_LINE_WORKLOAD);

    for (const lineRes of report.lines) {
      expect(lineRes.levers).toHaveLength(4);
      expect(lineRes.levers[0].before).toBeCloseTo(
        lineRes.baselineCost.total,
        6,
      );

      for (let i = 0; i < lineRes.levers.length; i++) {
        const lever = lineRes.levers[i];
        expect(lever.savings).toBeGreaterThanOrEqual(0);
        expect(lever.before - lever.after).toBeCloseTo(lever.savings, 6);
        if (i > 0) {
          expect(lever.before).toBeCloseTo(lineRes.levers[i - 1].after, 6);
        }
      }

      const lastLever = lineRes.levers[lineRes.levers.length - 1];
      expect(lastLever.after).toBeCloseTo(lineRes.optimisedCost.total, 6);
      expect(lineRes.optimisedCost.total).toBeGreaterThanOrEqual(0);

      const sumLineLevers = lineRes.levers.reduce(
        (acc, l) => acc + l.savings,
        0,
      );
      expect(sumLineLevers).toBeCloseTo(
        lineRes.baselineCost.total - lineRes.optimisedCost.total,
        6,
      );
      expect(sumLineLevers).toBeCloseTo(lineRes.monthlySavings, 6);
    }

    const sumReportLevers =
      report.leverTotals.downgrade +
      report.leverTotals.routing +
      report.leverTotals.caching +
      report.leverTotals.batch;

    expect(sumReportLevers).toBeCloseTo(
      report.currentMonthly - report.optimisedMonthly,
      6,
    );
    expect(sumReportLevers).toBeCloseTo(report.monthlySavings, 6);
    expect(report.monthlySavings).toBeLessThanOrEqual(report.currentMonthly);
  });

  it("never credits caching savings on a model replaced by the downgrade lever", () => {
    // Case A: replaced model (GPT-6.3 Astra) has caching, final model (Mistral Small 4) does NOT.
    const replacedToUncached: WorkloadLine = {
      label: "Support chat",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.7,
      batchableShare: 0,
    };
    const resA = calculateLine(replacedToUncached);
    const downgradeA = resA.levers.find((l) => l.lever === "downgrade")!;
    const cachingA = resA.levers.find((l) => l.lever === "caching")!;

    expect(downgradeA.applied).toBe(true);
    expect(resA.finalModel.id).toBe("mistral-small-latest");
    expect(cachingA.applied).toBe(false);
    expect(cachingA.savings).toBe(0);

    // Case B: both replaced (GPT-6.3 Astra) and final (GPT-6 Luna) support caching.
    // Caching must be priced on GPT-6 Luna ($0.10 -> $0.01 = $5.40 saved),
    // NOT on replaced GPT-6.3 Astra ($8.00 -> $0.40 = $456.00 phantom savings).
    const replacedToCached: WorkloadLine = {
      label: "Ticket tagging",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 20,
      taskType: "classification",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.6,
      batchableShare: 0,
    };
    const resB = calculateLine(replacedToCached);
    const cachingB = resB.levers.find((l) => l.lever === "caching")!;

    expect(resB.finalModel.id).toBe("gpt-6-luna");
    expect(cachingB.applied).toBe(true);
    expect(cachingB.savings).toBeCloseTo(5.4, 6);
  });

  it("never applies routing on top of a downgraded line", () => {
    const report = calculate(MULTI_LINE_WORKLOAD);

    for (const lineRes of report.lines) {
      const downgrade = lineRes.levers.find((l) => l.lever === "downgrade")!;
      const routing = lineRes.levers.find((l) => l.lever === "routing")!;

      if (downgrade.applied) {
        expect(routing.applied).toBe(false);
        expect(routing.savings).toBe(0);
        expect(lineRes.routedSmallModel).toBeNull();
      }
    }

    // Confirm line #3 (DeepSeek V4 Pro frontier) WAS routed since it was not downgraded
    const frontierLine = report.lines[2];
    expect(
      frontierLine.levers.find((l) => l.lever === "downgrade")!.applied,
    ).toBe(false);
    expect(
      frontierLine.levers.find((l) => l.lever === "routing")!.applied,
    ).toBe(true);
    expect(frontierLine.routedSmallModel?.id).toBe("deepseek-flash");
  });

  it("applies Meterline's 20% committed capacity only to remaining spend, separate from self-serve levers", () => {
    const report = calculate(MULTI_LINE_WORKLOAD);

    expect(report.committedCapacity.discountRate).toBe(0.2);
    expect(report.committedCapacity.monthlySavings).toBeCloseTo(
      report.optimisedMonthly * 0.2,
      6,
    );
    expect(report.committedCapacity.monthlyAfterDiscount).toBeCloseTo(
      report.optimisedMonthly * 0.8,
      6,
    );
    // Strictly less than 20% of unoptimised baseline spend
    expect(report.committedCapacity.monthlySavings).toBeLessThan(
      report.currentMonthly * 0.2,
    );
  });
});
