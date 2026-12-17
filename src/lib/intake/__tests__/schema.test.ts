import { describe, expect, it } from "vitest";
import { parseIntakeResponse } from "@/lib/intake/schema";

const VALID_PAYLOAD = {
  lines: [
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
      inferred: [
        "avgInputTokens",
        "avgOutputTokens",
        "qualityRequirement",
        "avgInputTokens", // duplicate should be deduplicated
      ],
    },
    {
      label: "Nightly ticket tagging",
      modelId: null,
      requestsPerMonth: 200_000,
      avgInputTokens: 400,
      avgOutputTokens: 20,
      taskType: "classification",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0,
      batchableShare: 1,
      inferred: ["modelId", "avgInputTokens", "avgOutputTokens"],
    },
  ],
  notes: "Mapped GPT-4-class to OpenAI flagship; inferred token sizes for both pipelines.",
};

describe("intake LLM schema — valid payloads", () => {
  it("parses valid multi-line JSON and preserves deduplicated inferred fields", () => {
    const res = parseIntakeResponse(JSON.stringify(VALID_PAYLOAD));

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.lines).toHaveLength(2);
    expect(res.data.lines[0].modelId).toBe("gpt-6.3-astra");
    expect(res.data.lines[0].inferred).toEqual([
      "avgInputTokens",
      "avgOutputTokens",
      "qualityRequirement",
    ]);
    expect(res.data.lines[1].modelId).toBeNull();
    expect(res.data.lines[1].batchableShare).toBe(1);
    expect(res.data.notes).toContain("GPT-4-class");
  });

  it("parses JSON wrapped in markdown code fences", () => {
    const fencedJson = `\n\`\`\`json\n${JSON.stringify(VALID_PAYLOAD, null, 2)}\n\`\`\`\n`;
    const fencedPlain = `\`\`\`\n${JSON.stringify(VALID_PAYLOAD)}\n\`\`\``;

    const resA = parseIntakeResponse(fencedJson);
    const resB = parseIntakeResponse(fencedPlain);

    expect(resA.ok).toBe(true);
    expect(resB.ok).toBe(true);
    if (resA.ok && resB.ok) {
      expect(resA.data.lines).toHaveLength(2);
      expect(resB.data.lines).toHaveLength(2);
    }
  });

  it("accepts an already-parsed object payload directly", () => {
    const res = parseIntakeResponse(VALID_PAYLOAD);

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.lines[0].label).toBe("Support bot");
    }
  });

  it("accepts an empty lines array with a note when input does not describe LLM usage", () => {
    const res = parseIntakeResponse(
      JSON.stringify({
        lines: [],
        notes: "Input did not describe an LLM API workload.",
      }),
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.lines).toEqual([]);
      expect(res.data.notes).toContain("did not describe");
    }
  });
});
