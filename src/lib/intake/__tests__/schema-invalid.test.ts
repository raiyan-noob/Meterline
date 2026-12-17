import { describe, expect, it } from "vitest";
import { parseIntakeResponse } from "@/lib/intake/schema";

function makeValidLine(overrides: Record<string, unknown> = {}) {
  return {
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachedPrefixShare: 0.5,
    batchableShare: 0,
    inferred: ["avgInputTokens"],
    ...overrides,
  };
}

describe("intake LLM schema — invalid payloads", () => {
  it("rejects negative or non-integer token counts and request volumes", () => {
    const cases = [
      makeValidLine({ avgInputTokens: -10 }),
      makeValidLine({ avgOutputTokens: -1 }),
      makeValidLine({ requestsPerMonth: -500 }),
      makeValidLine({ requestsPerMonth: 123.45 }),
      makeValidLine({ avgInputTokens: 100.5 }),
    ];

    for (const badLine of cases) {
      const res = parseIntakeResponse({ lines: [badLine], notes: "" });
      expect(res.ok).toBe(false);
    }
  });

  it("rejects unknown task types, quality requirements, and invalid inferred field names", () => {
    const badTask = parseIntakeResponse({
      lines: [makeValidLine({ taskType: "translation" })],
      notes: "",
    });
    const badQuality = parseIntakeResponse({
      lines: [makeValidLine({ qualityRequirement: "ultra_frontier" })],
      notes: "",
    });
    const badInferred = parseIntakeResponse({
      lines: [makeValidLine({ inferred: ["nonExistentField"] })],
      notes: "",
    });

    expect(badTask.ok).toBe(false);
    expect(badQuality.ok).toBe(false);
    expect(badInferred.ok).toBe(false);
  });

  it("rejects caching and batch shares outside 0..1", () => {
    const overCache = parseIntakeResponse({
      lines: [makeValidLine({ cachedPrefixShare: 1.2 })],
      notes: "",
    });
    const underCache = parseIntakeResponse({
      lines: [makeValidLine({ cachedPrefixShare: -0.05 })],
      notes: "",
    });
    const overBatch = parseIntakeResponse({
      lines: [makeValidLine({ batchableShare: 50 })],
      notes: "",
    });

    expect(overCache.ok).toBe(false);
    expect(underCache.ok).toBe(false);
    expect(overBatch.ok).toBe(false);
  });

  it("rejects missing required fields and hallucinated model IDs not in MODEL_CATALOG", () => {
    const missingField = parseIntakeResponse({
      lines: [
        {
          label: "Incomplete line",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 10_000,
        },
      ],
      notes: "",
    });
    const missingNotes = parseIntakeResponse({
      lines: [makeValidLine()],
    });
    const hallucinatedModel = parseIntakeResponse({
      lines: [makeValidLine({ modelId: "gpt-4-turbo-nonexistent" })],
      notes: "",
    });

    expect(missingField.ok).toBe(false);
    expect(missingNotes.ok).toBe(false);
    expect(hallucinatedModel.ok).toBe(false);
    if (!hallucinatedModel.ok) {
      expect(hallucinatedModel.reason).toContain("modelId");
    }
  });

  it("rejects garbage strings, empty responses, arrays, and null without throwing", () => {
    const badInputs: unknown[] = [
      "Sure! Here is your analysis: you spend $500/month.",
      "",
      "   ",
      "{not valid json",
      "```json\n{broken\n```",
      "[]",
      null,
      undefined,
      42,
    ];

    for (const input of badInputs) {
      const res = parseIntakeResponse(input);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason.length).toBeGreaterThan(5);
      }
    }
  });
});
