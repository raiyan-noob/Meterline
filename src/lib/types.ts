/**
 * Shared domain types. Zod schemas in `src/lib/intake/schema.ts` are the runtime
 * source of truth; these types are inferred from them where possible.
 */

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;
export type Provider = (typeof PROVIDERS)[number];

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type QualityTier = "frontier" | "good" | "budget";
export type ModelSize = "flagship" | "mid" | "small";

/** Prices are USD per 1M tokens, copied from official pricing pages (see PRICING_SOURCES.md). */
export interface ModelPrice {
  id: string;
  provider: Provider;
  displayName: string;
  size: ModelSize;
  inputPerM: number;
  outputPerM: number;
  /** Price for cached input reads; null if the provider has no prompt caching for this model. */
  cachedInputPerM: number | null;
  /** Price for cache writes, if billed separately; null if not applicable. */
  cacheWritePerM: number | null;
  /** Batch discount as a fraction (0.5 = 50% off); null if no batch API. */
  batchDiscount: number | null;
  sourceUrl: string;
  checkedAt: string; // YYYY-MM-DD
}
