import { describe, expect, it } from "vitest";
import { MODEL_CATALOG, modelsByProvider } from "@/lib/pricing/catalog";
import {
  eligibleModels,
  getModelTier,
  meetsRequirement,
  TIERS,
} from "@/lib/pricing/tiers";
import {
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type QualityTier,
} from "@/lib/types";

const TIER_ORDER: Record<QualityTier, number> = {
  budget: 1,
  good: 2,
  frontier: 3,
};

describe("model quality tiers", () => {
  it("assigns a valid tier to every catalog model for every task type with no orphans", () => {
    const catalogIds = new Set(MODEL_CATALOG.map((m) => m.id));

    for (const task of TASK_TYPES) {
      const taskTiers = TIERS[task];
      const tierIds = Object.keys(taskTiers);

      expect(tierIds.length).toBe(catalogIds.size);

      for (const id of catalogIds) {
        expect(["frontier", "good", "budget"]).toContain(taskTiers[id]);
      }

      for (const id of tierIds) {
        expect(catalogIds.has(id)).toBe(true);
      }
    }
  });

  it("evaluates meetsRequirement accurately for every tier/requirement pair", () => {
    expect(meetsRequirement("frontier", "frontier")).toBe(true);
    expect(meetsRequirement("good", "frontier")).toBe(false);
    expect(meetsRequirement("budget", "frontier")).toBe(false);

    expect(meetsRequirement("frontier", "good_enough")).toBe(true);
    expect(meetsRequirement("good", "good_enough")).toBe(true);
    expect(meetsRequirement("budget", "good_enough")).toBe(false);

    expect(meetsRequirement("frontier", "cheapest")).toBe(true);
    expect(meetsRequirement("good", "cheapest")).toBe(true);
    expect(meetsRequirement("budget", "cheapest")).toBe(true);
  });

  it("keeps tiers monotonic within each provider (flagship >= mid >= small)", () => {
    for (const task of TASK_TYPES) {
      for (const provider of PROVIDERS) {
        const models = modelsByProvider(provider);
        const flagship = models.find((m) => m.size === "flagship")!;
        const mid = models.find((m) => m.size === "mid");
        const small = models.find((m) => m.size === "small")!;

        const flagshipRank = TIER_ORDER[getModelTier(task, flagship.id)!];
        const smallRank = TIER_ORDER[getModelTier(task, small.id)!];
        expect(flagshipRank).toBeGreaterThanOrEqual(smallRank);

        if (mid) {
          const midRank = TIER_ORDER[getModelTier(task, mid.id)!];
          expect(flagshipRank).toBeGreaterThanOrEqual(midRank);
          expect(midRank).toBeGreaterThanOrEqual(smallRank);
        }
      }
    }
  });

  it("returns eligible models for every task and requirement and reflects task differences", () => {
    for (const task of TASK_TYPES) {
      for (const req of QUALITY_REQUIREMENTS) {
        expect(eligibleModels(task, req).length).toBeGreaterThan(0);
      }
    }

    // Small classification workhorses meet "good_enough" on classification but stay "budget" on code/agentic.
    expect(getModelTier("classification", "claude-haiku-5-5")).toBe("good");
    expect(getModelTier("code", "claude-haiku-5-5")).toBe("budget");
    expect(getModelTier("agentic", "claude-haiku-5-5")).toBe("budget");
    expect(getModelTier("agentic", "deepseek-flash")).toBe("good");
  });
});
