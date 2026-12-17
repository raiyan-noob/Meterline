import { describe, expect, it } from "vitest";
import { monthlyCost } from "@/lib/engine/cost";
import {
  applyCachingLever,
  effectiveCachedInputRate,
} from "@/lib/engine/levers/caching";
import { applyRoutingLever } from "@/lib/engine/levers/routing";
import type { WorkloadLine } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    label: "Support bot",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 200,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachedPrefixShare: 0.6,
    batchableShare: 0,
    ...overrides,
  };
}

describe("prompt caching lever", () => {
  it("calculates exact caching savings when there is no separate cache-write fee", () => {
    const sol = getModel("gpt-6.2-sol")!; // $2/M in, $0.10/M cached, $10/M out
    const line = makeLine({ modelId: sol.id, cachedPrefixShare: 0.6 });
    const before = monthlyCost(line, sol); // $200 in + $200 out = $400

    const res = applyCachingLever(line, sol, before);

    // Uncached: 40M * $2 = $80; Cached: 60M * $0.10 = $6; Output: $200 -> $286 (saves $114)
    expect(res.lever.applied).toBe(true);
    expect(res.cost.input).toBeCloseTo(80, 6);
    expect(res.cost.cachedInput).toBeCloseTo(6, 6);
    expect(res.cost.output).toBeCloseTo(200, 6);
    expect(res.cost.total).toBeCloseTo(286, 6);
    expect(res.lever.savings).toBeCloseTo(114, 6);
  });

  it("amortises Anthropic's 5m cache-write fee over 10 requests per TTL window", () => {
    const sonnet = getModel("claude-sonnet-5-5")!; // $2/M in, $2.50/M write, $0.10/M read, $10/M out
    // Effective cached rate = (2.50 + 9 * 0.10) / 10 = $0.34/M
    expect(effectiveCachedInputRate(sonnet, 1_000)).toBeCloseTo(0.34, 6);

    const line = makeLine({ modelId: sonnet.id, cachedPrefixShare: 0.5 });
    const before = monthlyCost(line, sonnet); // $200 in + $200 out = $400

    const res = applyCachingLever(line, sonnet, before);

    // Uncached: 50M * $2 = $100; Cached: 50M * $0.34 = $17; Output: $200 -> $317 (saves $83)
    expect(res.lever.applied).toBe(true);
    expect(res.cost.input).toBeCloseTo(100, 6);
    expect(res.cost.cachedInput).toBeCloseTo(17, 6);
    expect(res.cost.total).toBeCloseTo(317, 6);
    expect(res.lever.savings).toBeCloseTo(83, 6);
    expect(res.lever.note).toContain("10 requests");
  });

  it("returns zero savings when the final model does not support prompt caching", () => {
    const mistralSmall = getModel("mistral-small-latest")!; // cachedInputPerM = null
    const line = makeLine({ modelId: mistralSmall.id, cachedPrefixShare: 0.8 });
    const before = monthlyCost(line, mistralSmall);

    const res = applyCachingLever(line, mistralSmall, before);

    expect(res.lever.applied).toBe(false);
    expect(res.lever.savings).toBe(0);
    expect(res.cost).toEqual(before);
  });

  it("skips caching when repeated prefix share is 0 or monthly volume is below 1,000 requests", () => {
    const sol = getModel("gpt-6.2-sol")!;

    const noPrefix = makeLine({ modelId: sol.id, cachedPrefixShare: 0 });
    const noPrefixRes = applyCachingLever(
      noPrefix,
      sol,
      monthlyCost(noPrefix, sol),
    );
    expect(noPrefixRes.lever.applied).toBe(false);
    expect(noPrefixRes.lever.savings).toBe(0);

    const lowVolume = makeLine({
      modelId: sol.id,
      requestsPerMonth: 500,
      cachedPrefixShare: 0.7,
    });
    const lowVolRes = applyCachingLever(
      lowVolume,
      sol,
      monthlyCost(lowVolume, sol),
    );
    expect(lowVolRes.lever.applied).toBe(false);
    expect(lowVolRes.lever.savings).toBe(0);
  });

  it("prices caching only on the cached-capable slice when traffic is routed across models", () => {
    const large = getModel("mistral-large-latest")!; // $0.70/M in, $0.07/M cached, $2.10/M out
    const line = makeLine({
      modelId: large.id,
      taskType: "chat", // routing split = 30% to ministral-3b-latest (no caching)
      cachedPrefixShare: 0.5,
    });

    const baseline = monthlyCost(line, large);
    const routed = applyRoutingLever(line, large, baseline, false);
    // 70% Large 4 ($78.40) + 30% Ministral 3B ($3.60) = $82.00
    expect(routed.cost.total).toBeCloseTo(82, 6);

    const cached = applyCachingLever(line, large, routed.cost, {
      smallModel: routed.routedSmallModel!,
      share: routed.routedShare,
    });

    // Only 70% Large 4 caches 50% of input: saves 35M * ($0.70 - $0.07) / 1M = $22.05
    expect(cached.lever.applied).toBe(true);
    expect(cached.cost.total).toBeCloseTo(59.95, 6);
    expect(cached.lever.savings).toBeCloseTo(22.05, 6);
  });
});
