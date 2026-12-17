import { describe, expect, it } from "vitest";
import type { IntakeLine } from "@/lib/intake/schema";
import { mapIntakeLinesToWorkload } from "@/lib/intake/toWorkload";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";

describe("mapIntakeLinesToWorkload", () => {
  it("preserves explicit catalog modelId and existing inferred fields", () => {
    const input: IntakeLine[] = [
      {
        label: "Support chat",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 40_000,
        avgInputTokens: 800,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        cachedPrefixShare: 0.6,
        batchableShare: 0,
        inferred: ["avgInputTokens", "avgOutputTokens"],
      },
    ];

    const [line] = mapIntakeLinesToWorkload(input);
    expect(line.modelId).toBe("claude-sonnet-5-5");
    expect(line.inferred).toEqual(["avgInputTokens", "avgOutputTokens"]);
  });

  it("assigns fallback catalog model and marks modelId as inferred when modelId is null", () => {
    const input: IntakeLine[] = [
      {
        label: "Nightly classifier",
        modelId: null,
        requestsPerMonth: 100_000,
        avgInputTokens: 400,
        avgOutputTokens: 20,
        taskType: "classification",
        qualityRequirement: "cheapest",
        cachedPrefixShare: 0,
        batchableShare: 1,
        inferred: ["avgInputTokens"],
      },
    ];

    const [line] = mapIntakeLinesToWorkload(input);
    expect(line.modelId).toBe(MODEL_CATALOG[0].id);
    expect(line.inferred).toEqual(["avgInputTokens", "modelId"]);
  });

  it("omits inferred when no fields were inferred and modelId is valid", () => {
    const input: IntakeLine[] = [
      {
        label: "Code helper",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 10_000,
        avgInputTokens: 1500,
        avgOutputTokens: 600,
        taskType: "code",
        qualityRequirement: "frontier",
        cachedPrefixShare: 0,
        batchableShare: 0,
        inferred: [],
      },
    ];

    const [line] = mapIntakeLinesToWorkload(input);
    expect(line.inferred).toBeUndefined();
  });
});
