import type { MappedWorkloadLine } from "@/lib/intake/toWorkload";
import { getModel, MODEL_CATALOG } from "@/lib/pricing/catalog";
import type { TaskType } from "@/lib/types";

export type CsvImportSource = "openai" | "anthropic" | "generic";

export interface CsvImportSummary {
  source: CsvImportSource;
  rowCount: number;
  daySpan: number;
  scaleFactor: number;
  lines: MappedWorkloadLine[];
  warnings: string[];
}

export type CsvImportResult =
  | { ok: true; data: CsvImportSummary }
  | { ok: false; reason: string };

const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB client-side guard
const MAX_IMPORTED_LINES = 20;

/** RFC-4180 CSV parser supporting quoted fields, embedded commas, and CRLF/LF. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const normalized = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];

    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v.length > 0)) rows.push(row);
  }

  return rows;
}

function normalizeHeader(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function findColumn(headers: readonly string[], candidates: readonly string[]): number {
  for (const candidate of candidates) {
    const exact = headers.indexOf(candidate);
    if (exact !== -1) return exact;
  }
  for (const candidate of candidates) {
    const partial = headers.findIndex((h) => h.includes(candidate));
    if (partial !== -1) return partial;
  }
  return -1;
}

function parseNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,\s]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function parseDateDayKey(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Unix timestamp in seconds
  if (/^\d{9,10}$/.test(trimmed)) {
    const d = new Date(Number(trimmed) * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  // ISO date prefix YYYY-MM-DD
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (iso) return iso[1];

  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  return null;
}

interface ModelResolution {
  modelId: string;
  mappedFromLegacy: boolean;
}

/**
 * Map a CSV model string (exact catalog ID or common OpenAI/Anthropic/Google/Mistral/DeepSeek
 * console export names like `gpt-4o-2024-08-06`, `claude-3-5-sonnet-20241022`) to a catalog model.
 */
export function resolveCsvModelId(rawModel: string): ModelResolution | null {
  const cleaned = rawModel.trim();
  if (!cleaned) return null;

  if (getModel(cleaned)) {
    return { modelId: cleaned, mappedFromLegacy: false };
  }

  const lower = cleaned.toLowerCase();

  // Exact case-insensitive catalog match
  const exactCi = MODEL_CATALOG.find((m) => m.id.toLowerCase() === lower);
  if (exactCi) return { modelId: exactCi.id, mappedFromLegacy: false };

  // OpenAI console names
  if (lower.includes("gpt") || lower.startsWith("o1") || lower.startsWith("o3") || lower.startsWith("o4")) {
    if (lower.includes("mini") || lower.includes("nano") || lower.includes("luna") || lower.includes("3.5")) {
      return { modelId: "gpt-6-luna", mappedFromLegacy: true };
    }
    if (lower.includes("sol") || lower.includes("4o-mid")) {
      return { modelId: "gpt-6.2-sol", mappedFromLegacy: true };
    }
    return { modelId: "gpt-6.3-astra", mappedFromLegacy: true };
  }

  // Anthropic console names
  if (lower.includes("claude")) {
    if (lower.includes("haiku")) {
      return { modelId: "claude-haiku-5-5", mappedFromLegacy: true };
    }
    if (lower.includes("sonnet")) {
      return { modelId: "claude-sonnet-5-5", mappedFromLegacy: true };
    }
    return { modelId: "claude-fable-5-2", mappedFromLegacy: true };
  }

  // Google Gemini names
  if (lower.includes("gemini")) {
    if (lower.includes("lite") || lower.includes("flash")) {
      return { modelId: "gemini-3.5-flash-lite", mappedFromLegacy: true };
    }
    if (lower.includes("hydrogen")) {
      return { modelId: "gemini-4-hydrogen", mappedFromLegacy: true };
    }
    return { modelId: "gemini-4-carbon", mappedFromLegacy: true };
  }

  // Mistral names
  if (lower.includes("ministral")) {
    return { modelId: "ministral-3b-latest", mappedFromLegacy: true };
  }
  if (lower.includes("mistral")) {
    if (lower.includes("small")) {
      return { modelId: "mistral-small-latest", mappedFromLegacy: true };
    }
    return { modelId: "mistral-large-latest", mappedFromLegacy: true };
  }

  // DeepSeek names
  if (lower.includes("deepseek")) {
    if (lower.includes("flash") || lower.includes("chat")) {
      return { modelId: "deepseek-flash", mappedFromLegacy: true };
    }
    return { modelId: "deepseek-v4-pro", mappedFromLegacy: true };
  }

  // Together / open-weight names
  if (lower.includes("kimi")) {
    return { modelId: "moonshotai/Kimi-K3.1-Pro", mappedFromLegacy: true };
  }
  if (lower.includes("qwen")) {
    return { modelId: "Qwen/Qwen3.5-9B", mappedFromLegacy: true };
  }
  if (lower.includes("llama") || lower.includes("muse")) {
    return { modelId: "meta-models/Muse-Glimmer-30B", mappedFromLegacy: true };
  }

  return null;
}

function guessTaskType(avgInput: number, avgOutput: number): TaskType {
  if (avgOutput <= 40 && avgInput <= 800) return "classification";
  if (avgInput >= 2500 && avgOutput <= 600) return "rag";
  if (avgOutput >= 500 && avgInput >= 1200) return "code";
  return "chat";
}

function detectSource(headers: readonly string[]): CsvImportSource {
  if (
    headers.some(
      (h) =>
        h.includes("snapshot_id") ||
        h.includes("n_context_tokens") ||
        h.includes("n_generated_tokens") ||
        h.includes("num_model_requests"),
    )
  ) {
    return "openai";
  }
  if (
    headers.some(
      (h) =>
        h.includes("cache_read_input_tokens") ||
        h.includes("cache_creation_input_tokens") ||
        h.includes("uncached_input_tokens"),
    )
  ) {
    return "anthropic";
  }
  return "generic";
}

interface AggregatedBucket {
  rawModel: string;
  modelId: string;
  mappedFromLegacy: boolean;
  requests: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  batchRequests: number;
}

/**
 * Parse an OpenAI or Anthropic usage CSV export and aggregate rows by model into
 * Meterline workload lines, scaling multi-day exports proportionally to 30 days.
 */
export function parseUsageCsv(csvText: string): CsvImportResult {
  if (!csvText || !csvText.trim()) {
    return { ok: false, reason: "The uploaded CSV file is empty." };
  }

  if (new TextEncoder().encode(csvText).byteLength > MAX_CSV_BYTES) {
    return {
      ok: false,
      reason: "CSV file is larger than 2 MB. Export a shorter date range and try again.",
    };
  }

  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      ok: false,
      reason: "CSV needs a header row and at least one usage row.",
    };
  }

  const headers = rows[0].map(normalizeHeader);
  const source = detectSource(headers);

  const modelCol = findColumn(headers, [
    "snapshot_id",
    "model_id",
    "model",
    "model_name",
  ]);
  const requestsCol = findColumn(headers, [
    "n_requests",
    "num_model_requests",
    "request_count",
    "requests",
    "calls",
  ]);
  const inputCol = findColumn(headers, [
    "n_context_tokens_total",
    "input_tokens",
    "uncached_input_tokens",
    "prompt_tokens",
    "context_tokens",
  ]);
  const cachedCol = findColumn(headers, [
    "n_cached_context_tokens_total",
    "input_cached_tokens",
    "cache_read_input_tokens",
    "cached_input_tokens",
    "cached_tokens",
  ]);
  const outputCol = findColumn(headers, [
    "n_generated_tokens_total",
    "output_tokens",
    "completion_tokens",
    "generated_tokens",
  ]);
  const dateCol = findColumn(headers, [
    "aggregation_timestamp",
    "start_time",
    "date",
    "day",
    "timestamp",
    "usage_date",
  ]);
  const batchCol = findColumn(headers, ["batch", "is_batch", "service_tier"]);

  if (modelCol === -1) {
    return {
      ok: false,
      reason:
        "Could not find a model column (expected headers like `model`, `model_id`, or `snapshot_id`).",
    };
  }

  if (inputCol === -1 && outputCol === -1) {
    return {
      ok: false,
      reason:
        "Could not find token columns (expected OpenAI or Anthropic usage CSV headers like `input_tokens` / `n_context_tokens_total`).",
    };
  }

  const buckets = new Map<string, AggregatedBucket>();
  const distinctDays = new Set<string>();
  const warnings: string[] = [];
  const unmappedModels = new Set<string>();
  let processedRows = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rawModel = row[modelCol]?.trim() ?? "";
    if (!rawModel) continue;

    const resolution = resolveCsvModelId(rawModel);
    if (!resolution) {
      unmappedModels.add(rawModel);
      continue;
    }

    const inputRaw = inputCol !== -1 ? parseNumber(row[inputCol]) : 0;
    const cachedRaw = cachedCol !== -1 ? parseNumber(row[cachedCol]) : 0;
    const outputRaw = outputCol !== -1 ? parseNumber(row[outputCol]) : 0;
    const reqRaw = requestsCol !== -1 ? parseNumber(row[requestsCol]) : 0;

    if (inputRaw === 0 && outputRaw === 0 && cachedRaw === 0 && reqRaw === 0) {
      continue;
    }

    // Anthropic `uncached_input_tokens` excludes cached reads, whereas OpenAI
    // `n_context_tokens_total` includes them; normalize to total input tokens.
    const inputHeader = inputCol !== -1 ? headers[inputCol] : "";
    const totalInput =
      inputHeader.includes("uncached") || source === "anthropic"
        ? inputRaw + cachedRaw
        : Math.max(inputRaw, cachedRaw);

    const requests =
      reqRaw > 0
        ? reqRaw
        : Math.max(1, Math.round((totalInput + outputRaw) / 1000));

    const batchVal = batchCol !== -1 ? (row[batchCol] ?? "").toLowerCase() : "";
    const isBatch =
      batchVal === "true" || batchVal === "1" || batchVal.includes("batch");

    if (dateCol !== -1) {
      const dayKey = parseDateDayKey(row[dateCol]);
      if (dayKey) distinctDays.add(dayKey);
    }

    const key = `${resolution.modelId}:${rawModel.toLowerCase()}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.requests += requests;
      existing.inputTokens += totalInput;
      existing.cachedInputTokens += cachedRaw;
      existing.outputTokens += outputRaw;
      existing.batchRequests += isBatch ? requests : 0;
    } else {
      buckets.set(key, {
        rawModel,
        modelId: resolution.modelId,
        mappedFromLegacy: resolution.mappedFromLegacy,
        requests,
        inputTokens: totalInput,
        cachedInputTokens: cachedRaw,
        outputTokens: outputRaw,
        batchRequests: isBatch ? requests : 0,
      });
    }
    processedRows++;
  }

  if (unmappedModels.size > 0) {
    warnings.push(
      `Skipped non-catalog / non-text models: ${Array.from(unmappedModels).slice(0, 4).join(", ")}.`,
    );
  }

  if (buckets.size === 0) {
    return {
      ok: false,
      reason:
        "No matching text LLM rows with non-zero usage were found in that CSV.",
    };
  }

  // Scale partial-month exports (e.g. 7-day CSV) up to a 30-day monthly baseline
  const daySpan = distinctDays.size > 0 ? distinctDays.size : 30;
  const scaleFactor = daySpan < 28 || daySpan > 31 ? 30 / daySpan : 1;
  if (scaleFactor !== 1) {
    warnings.push(
      `Scaled ${daySpan}-day CSV export proportionally (×${scaleFactor.toFixed(2)}) to a 30-day monthly estimate.`,
    );
  }

  const lines: MappedWorkloadLine[] = Array.from(buckets.values())
    .sort((a, b) => b.inputTokens + b.outputTokens - (a.inputTokens + a.outputTokens))
    .slice(0, MAX_IMPORTED_LINES)
    .map((bucket) => {
      const requestsPerMonth = Math.min(
        1_000_000_000,
        Math.max(1, Math.round(bucket.requests * scaleFactor)),
      );
      const avgInputTokens = Math.min(
        2_000_000,
        Math.max(0, Math.round(bucket.inputTokens / Math.max(1, bucket.requests))),
      );
      const avgOutputTokens = Math.min(
        200_000,
        Math.max(0, Math.round(bucket.outputTokens / Math.max(1, bucket.requests))),
      );
      const cachedPrefixShare =
        bucket.inputTokens > 0
          ? Math.min(
              1,
              Math.round((bucket.cachedInputTokens / bucket.inputTokens) * 20) / 20,
            )
          : 0;
      const batchableShare =
        bucket.requests > 0
          ? Math.min(
              1,
              Math.round((bucket.batchRequests / bucket.requests) * 20) / 20,
            )
          : 0;

      const inferred: string[] = ["taskType", "qualityRequirement"];
      if (bucket.mappedFromLegacy) inferred.push("modelId");
      if (requestsCol === -1) inferred.push("requestsPerMonth");
      if (cachedCol === -1) inferred.push("cachedPrefixShare");
      if (batchCol === -1) inferred.push("batchableShare");

      return {
        label: bucket.rawModel.slice(0, 80),
        modelId: bucket.modelId,
        requestsPerMonth,
        avgInputTokens,
        avgOutputTokens,
        taskType: guessTaskType(avgInputTokens, avgOutputTokens),
        qualityRequirement: "good_enough",
        cachedPrefixShare,
        batchableShare,
        inferred,
      };
    });

  return {
    ok: true,
    data: {
      source,
      rowCount: processedRows,
      daySpan,
      scaleFactor,
      lines,
      warnings,
    },
  };
}

/** Tiny downloadable sample OpenAI-style CSV so reviewers can test import in one click. */
export const SAMPLE_USAGE_CSV = [
  "aggregation_timestamp,snapshot_id,n_requests,n_context_tokens_total,n_cached_context_tokens_total,n_generated_tokens_total,batch",
  "2026-12-01,gpt-4o,2500,2500000,1250000,750000,false",
  "2026-12-02,gpt-4o,2500,2500000,1250000,750000,false",
  "2026-12-01,claude-3-5-sonnet-20241022,4000,1600000,0,80000,true",
  "2026-12-02,claude-3-5-sonnet-20241022,4000,1600000,0,80000,true",
].join("\n");
