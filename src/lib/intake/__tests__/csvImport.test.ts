import { describe, expect, it } from "vitest";
import {
  parseUsageCsv,
  resolveCsvModelId,
  SAMPLE_USAGE_CSV,
} from "@/lib/intake/csvImport";

describe("usage CSV import (OpenAI & Anthropic)", () => {
  it("parses an OpenAI usage export, scales partial-month days to 30 days, and computes averages", () => {
    const csv = [
      "aggregation_timestamp,snapshot_id,n_requests,n_context_tokens_total,n_cached_context_tokens_total,n_generated_tokens_total",
      "2026-12-01,gpt-4o,1000,1000000,500000,300000",
      "2026-12-02,gpt-4o,1000,1000000,500000,300000",
    ].join("\n");

    const res = parseUsageCsv(csv);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.source).toBe("openai");
    expect(res.data.daySpan).toBe(2);
    expect(res.data.scaleFactor).toBe(15);
    expect(res.data.lines).toHaveLength(1);

    const [line] = res.data.lines;
    expect(line.modelId).toBe("gpt-6.3-astra");
    expect(line.requestsPerMonth).toBe(30_000);
    expect(line.avgInputTokens).toBe(1000);
    expect(line.avgOutputTokens).toBe(300);
    expect(line.cachedPrefixShare).toBe(0.5);
    expect(line.inferred).toContain("modelId");
    expect(line.inferred).toContain("taskType");
  });

  it("parses an Anthropic usage CSV combining uncached + cache_read_input_tokens", () => {
    const csv = [
      "date,model_id,requests,uncached_input_tokens,cache_read_input_tokens,output_tokens,service_tier",
      "2026-12-01,claude-3-5-haiku-20241022,5000,1000000,1000000,100000,batch",
    ].join("\n");

    const res = parseUsageCsv(csv);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.source).toBe("anthropic");
    const [line] = res.data.lines;
    expect(line.modelId).toBe("claude-haiku-5-5");
    expect(line.avgInputTokens).toBe(400);
    expect(line.avgOutputTokens).toBe(20);
    expect(line.cachedPrefixShare).toBe(0.5);
    expect(line.batchableShare).toBe(1);
    expect(line.taskType).toBe("classification");
  });

  it("rejects empty or unrecognized CSVs safely and supports the bundled sample CSV", () => {
    expect(parseUsageCsv("").ok).toBe(false);
    expect(parseUsageCsv("foo,bar\n1,2").ok).toBe(false);
    expect(resolveCsvModelId("whisper-1")).toBeNull();

    const sample = parseUsageCsv(SAMPLE_USAGE_CSV);
    expect(sample.ok).toBe(true);
    if (sample.ok) {
      expect(sample.data.lines.length).toBe(2);
    }
  });
});
