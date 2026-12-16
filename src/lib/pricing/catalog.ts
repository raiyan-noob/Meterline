import type { ModelPrice, Provider } from "@/lib/types";

/** Bump whenever any price changes; stored with every saved report. */
export const PRICING_VERSION = "2026-12-16";

/** Flat committed-capacity discount offered by Meterline (see PRICING_SOURCES.md). */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/**
 * Sourced per-token price catalog across 6 providers (USD per 1M tokens).
 * Every number traces verbatim to PRICING_SOURCES.md (checked 2026-12-16).
 * Note: DeepSeek's first-party API exposes 2 active text models (flagship + small).
 */
export const MODEL_CATALOG: readonly ModelPrice[] = [
  // OpenAI
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    displayName: "GPT-6.3 Astra",
    size: "flagship",
    inputPerM: 8.0,
    outputPerM: 40.0,
    cachedInputPerM: 0.4,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://openai.com/business/pricing/#api",
    checkedAt: "2026-12-16",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    displayName: "GPT-6.2 Sol",
    size: "mid",
    inputPerM: 2.0,
    outputPerM: 10.0,
    cachedInputPerM: 0.1,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://openai.com/business/pricing/#api",
    checkedAt: "2026-12-16",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    displayName: "GPT-6 Luna",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cachedInputPerM: 0.01,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://openai.com/business/pricing/#api",
    checkedAt: "2026-12-16",
  },

  // Anthropic
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    displayName: "Claude Fable 5.2",
    size: "flagship",
    inputPerM: 8.0,
    outputPerM: 40.0,
    cachedInputPerM: 0.2,
    cacheWritePerM: 10.0,
    batchDiscount: 0.5,
    sourceUrl: "https://claude.com/pricing#api",
    checkedAt: "2026-12-16",
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    displayName: "Claude Sonnet 5.5",
    size: "mid",
    inputPerM: 2.0,
    outputPerM: 10.0,
    cachedInputPerM: 0.1,
    cacheWritePerM: 2.5,
    batchDiscount: 0.5,
    sourceUrl: "https://claude.com/pricing#api",
    checkedAt: "2026-12-16",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    displayName: "Claude Haiku 5.5",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cachedInputPerM: 0.01,
    cacheWritePerM: 0.125,
    batchDiscount: 0.5,
    longContext: {
      thresholdTokens: 100_000,
      inputPerM: 0.5,
      outputPerM: 2.5,
      cachedInputPerM: 0.05,
      cacheWritePerM: 0.625,
    },
    sourceUrl: "https://claude.com/pricing#api",
    checkedAt: "2026-12-16",
  },

  // Google (Gemini)
  {
    id: "gemini-4-carbon",
    provider: "google",
    displayName: "Gemini 4 Carbon",
    size: "flagship",
    inputPerM: 4.0,
    outputPerM: 20.0,
    cachedInputPerM: 0.2,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon",
    checkedAt: "2026-12-16",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    displayName: "Gemini 4 Hydrogen",
    size: "mid",
    inputPerM: 1.5,
    outputPerM: 7.5,
    cachedInputPerM: 0.075,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen",
    checkedAt: "2026-12-16",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    displayName: "Gemini 3.5 Flash-Lite",
    size: "small",
    inputPerM: 0.3,
    outputPerM: 2.5,
    cachedInputPerM: 0.03,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite",
    checkedAt: "2026-12-16",
  },

  // Mistral
  {
    id: "mistral-large-latest",
    provider: "mistral",
    displayName: "Mistral Large 4",
    size: "flagship",
    inputPerM: 0.7,
    outputPerM: 2.1,
    cachedInputPerM: 0.07,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedAt: "2026-12-16",
  },
  {
    id: "mistral-small-latest",
    provider: "mistral",
    displayName: "Mistral Small 4",
    size: "mid",
    inputPerM: 0.15,
    outputPerM: 0.6,
    cachedInputPerM: null,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedAt: "2026-12-16",
  },
  {
    id: "ministral-3b-latest",
    provider: "mistral",
    displayName: "Ministral 3 3B",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.1,
    cachedInputPerM: null,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedAt: "2026-12-16",
  },

  // DeepSeek (Peak list rates; 50% Off-Peak window acts as deferrable/batch lever)
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    displayName: "DeepSeek V4 Pro",
    size: "flagship",
    inputPerM: 1.32,
    outputPerM: 3.96,
    cachedInputPerM: 0.044,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    checkedAt: "2026-12-16",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    displayName: "DeepSeek V4.1 Flash",
    size: "small",
    inputPerM: 0.3,
    outputPerM: 1.2,
    cachedInputPerM: 0.006,
    cacheWritePerM: null,
    batchDiscount: 0.5,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    checkedAt: "2026-12-16",
  },

  // Together AI (open-weight hosted; text chat batch runs at standard rates -> batchDiscount null)
  {
    id: "moonshotai/Kimi-K3.1-Pro",
    provider: "together",
    displayName: "Kimi K3.1 Pro (Together)",
    size: "flagship",
    inputPerM: 2.0,
    outputPerM: 10.0,
    cachedInputPerM: 0.2,
    cacheWritePerM: null,
    batchDiscount: null,
    sourceUrl: "https://www.together.ai/models/kimi-k3-1-pro",
    checkedAt: "2026-12-16",
  },
  {
    id: "meta-models/Muse-Glimmer-30B",
    provider: "together",
    displayName: "Meta Muse Glimmer 30B (Together)",
    size: "mid",
    inputPerM: 0.35,
    outputPerM: 1.5,
    cachedInputPerM: 0.04,
    cacheWritePerM: null,
    batchDiscount: null,
    sourceUrl: "https://docs.together.ai/docs/serverless-models",
    checkedAt: "2026-12-16",
  },
  {
    id: "Qwen/Qwen3.5-9B",
    provider: "together",
    displayName: "Qwen3.5 9B (Together)",
    size: "small",
    inputPerM: 0.17,
    outputPerM: 0.25,
    cachedInputPerM: null,
    cacheWritePerM: null,
    batchDiscount: null,
    sourceUrl: "https://docs.together.ai/docs/serverless-models",
    checkedAt: "2026-12-16",
  },
];

const MODEL_BY_ID = new Map<string, ModelPrice>(
  MODEL_CATALOG.map((model) => [model.id, model]),
);

export function getModel(id: string): ModelPrice | undefined {
  return MODEL_BY_ID.get(id);
}

export function modelsByProvider(provider: Provider): readonly ModelPrice[] {
  return MODEL_CATALOG.filter((model) => model.provider === provider);
}

export function smallestModel(provider: Provider): ModelPrice {
  const match = MODEL_CATALOG.find(
    (model) => model.provider === provider && model.size === "small",
  );
  if (!match) {
    throw new Error(`No small model configured for provider "${provider}"`);
  }
  return match;
}
