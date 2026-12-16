import { describe, expect, it } from "vitest";
import { WorkloadLineSchema } from "@/lib/intake/schema";

// Day 0 smoke test so CI is green from the first commit. Replace with real tests (see TESTS.md).
describe("setup smoke test", () => {
  it("validates a well-formed workload line", () => {
    const result = WorkloadLineSchema.safeParse({
      label: "Support bot",
      modelId: "example-model",
      requestsPerMonth: 40_000,
      avgInputTokens: 1_200,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.6,
      batchableShare: 0,
    });
    expect(result.success).toBe(true);
  });
});
