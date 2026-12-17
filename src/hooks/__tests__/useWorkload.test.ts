import { describe, expect, it } from "vitest";
import {
  createDefaultLine,
  parseStoredWorkload,
  serializeWorkload,
} from "@/hooks/useWorkload";

describe("workload persistence helpers", () => {
  it("round-trips valid workload lines including inferred field markers", () => {
    const lines = [
      {
        ...createDefaultLine(1),
        label: "Support bot",
        inferred: ["avgInputTokens", "avgOutputTokens"],
      },
      {
        ...createDefaultLine(2, {
          label: "Nightly ticket tagging",
          modelId: "claude-sonnet-5-5",
          requestsPerMonth: 200_000,
          avgInputTokens: 400,
          avgOutputTokens: 20,
          taskType: "classification",
          qualityRequirement: "good_enough",
          cachedPrefixShare: 0.5,
          batchableShare: 1,
        }),
      },
    ];

    const raw = serializeWorkload(lines);
    const parsed = parseStoredWorkload(raw);

    expect(parsed).toEqual(lines);
  });

  it("returns null on null, empty, or corrupt JSON without throwing", () => {
    expect(parseStoredWorkload(null)).toBeNull();
    expect(parseStoredWorkload("")).toBeNull();
    expect(parseStoredWorkload("{not-valid-json")).toBeNull();
    expect(parseStoredWorkload("[]")).toBeNull();
  });

  it("rejects out-of-range values, wrong versions, empty lines, and unknown catalog models", () => {
    const base = createDefaultLine(1);

    // Wrong storage version
    expect(
      parseStoredWorkload(JSON.stringify({ version: 99, lines: [base] })),
    ).toBeNull();

    // Empty lines array
    expect(
      parseStoredWorkload(JSON.stringify({ version: 1, lines: [] })),
    ).toBeNull();

    // Negative tokens
    expect(
      parseStoredWorkload(
        JSON.stringify({
          version: 1,
          lines: [{ ...base, avgInputTokens: -50 }],
        }),
      ),
    ).toBeNull();

    // Share > 1
    expect(
      parseStoredWorkload(
        JSON.stringify({
          version: 1,
          lines: [{ ...base, cachedPrefixShare: 1.5 }],
        }),
      ),
    ).toBeNull();

    // Unknown/retired model ID not in MODEL_CATALOG
    expect(
      parseStoredWorkload(
        JSON.stringify({
          version: 1,
          lines: [{ ...base, modelId: "retired-unknown-model" }],
        }),
      ),
    ).toBeNull();
  });
});
