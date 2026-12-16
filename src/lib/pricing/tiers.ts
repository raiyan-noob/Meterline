import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import type {
  ModelPrice,
  QualityRequirement,
  QualityTier,
  TaskType,
} from "@/lib/types";

const TIER_RANK: Record<QualityTier, number> = {
  budget: 1,
  good: 2,
  frontier: 3,
};

const REQUIRED_MIN_RANK: Record<QualityRequirement, number> = {
  cheapest: 1,
  good_enough: 2,
  frontier: 3,
};

/**
 * Per-task quality tiers for every model in MODEL_CATALOG.
 * Mirrors MODEL_TIERS.md verbatim (checked 2026-12-16).
 */
export const TIERS: Record<TaskType, Record<string, QualityTier>> = {
  chat: {
    "gpt-6.3-astra": "frontier",
    "gpt-6.2-sol": "good",
    "gpt-6-luna": "budget",
    "claude-fable-5-2": "frontier",
    "claude-sonnet-5-5": "good",
    "claude-haiku-5-5": "budget",
    "gemini-4-carbon": "frontier",
    "gemini-4-hydrogen": "good",
    "gemini-3.5-flash-lite": "budget",
    "mistral-large-latest": "good",
    "mistral-small-latest": "good",
    "ministral-3b-latest": "budget",
    "deepseek-v4-pro": "frontier",
    "deepseek-flash": "good",
    "moonshotai/Kimi-K3.1-Pro": "frontier",
    "meta-models/Muse-Glimmer-30B": "good",
    "Qwen/Qwen3.5-9B": "budget",
  },
  classification: {
    "gpt-6.3-astra": "frontier",
    "gpt-6.2-sol": "frontier",
    "gpt-6-luna": "good",
    "claude-fable-5-2": "frontier",
    "claude-sonnet-5-5": "frontier",
    "claude-haiku-5-5": "good",
    "gemini-4-carbon": "frontier",
    "gemini-4-hydrogen": "frontier",
    "gemini-3.5-flash-lite": "good",
    "mistral-large-latest": "frontier",
    "mistral-small-latest": "good",
    "ministral-3b-latest": "budget",
    "deepseek-v4-pro": "frontier",
    "deepseek-flash": "good",
    "moonshotai/Kimi-K3.1-Pro": "frontier",
    "meta-models/Muse-Glimmer-30B": "good",
    "Qwen/Qwen3.5-9B": "good",
  },
  summarisation: {
    "gpt-6.3-astra": "frontier",
    "gpt-6.2-sol": "good",
    "gpt-6-luna": "budget",
    "claude-fable-5-2": "frontier",
    "claude-sonnet-5-5": "good",
    "claude-haiku-5-5": "good",
    "gemini-4-carbon": "frontier",
    "gemini-4-hydrogen": "good",
    "gemini-3.5-flash-lite": "good",
    "mistral-large-latest": "good",
    "mistral-small-latest": "good",
    "ministral-3b-latest": "budget",
    "deepseek-v4-pro": "frontier",
    "deepseek-flash": "good",
    "moonshotai/Kimi-K3.1-Pro": "frontier",
    "meta-models/Muse-Glimmer-30B": "good",
    "Qwen/Qwen3.5-9B": "budget",
  },
  code: {
    "gpt-6.3-astra": "frontier",
    "gpt-6.2-sol": "good",
    "gpt-6-luna": "budget",
    "claude-fable-5-2": "frontier",
    "claude-sonnet-5-5": "good",
    "claude-haiku-5-5": "budget",
    "gemini-4-carbon": "frontier",
    "gemini-4-hydrogen": "good",
    "gemini-3.5-flash-lite": "budget",
    "mistral-large-latest": "good",
    "mistral-small-latest": "good",
    "ministral-3b-latest": "budget",
    "deepseek-v4-pro": "frontier",
    "deepseek-flash": "good",
    "moonshotai/Kimi-K3.1-Pro": "frontier",
    "meta-models/Muse-Glimmer-30B": "budget",
    "Qwen/Qwen3.5-9B": "budget",
  },
  rag: {
    "gpt-6.3-astra": "frontier",
    "gpt-6.2-sol": "good",
    "gpt-6-luna": "budget",
    "claude-fable-5-2": "frontier",
    "claude-sonnet-5-5": "good",
    "claude-haiku-5-5": "budget",
    "gemini-4-carbon": "frontier",
    "gemini-4-hydrogen": "good",
    "gemini-3.5-flash-lite": "budget",
    "mistral-large-latest": "good",
    "mistral-small-latest": "good",
    "ministral-3b-latest": "budget",
    "deepseek-v4-pro": "frontier",
    "deepseek-flash": "good",
    "moonshotai/Kimi-K3.1-Pro": "frontier",
    "meta-models/Muse-Glimmer-30B": "good",
    "Qwen/Qwen3.5-9B": "budget",
  },
  agentic: {
    "gpt-6.3-astra": "frontier",
    "gpt-6.2-sol": "good",
    "gpt-6-luna": "budget",
    "claude-fable-5-2": "frontier",
    "claude-sonnet-5-5": "good",
    "claude-haiku-5-5": "budget",
    "gemini-4-carbon": "frontier",
    "gemini-4-hydrogen": "good",
    "gemini-3.5-flash-lite": "budget",
    "mistral-large-latest": "good",
    "mistral-small-latest": "budget",
    "ministral-3b-latest": "budget",
    "deepseek-v4-pro": "frontier",
    "deepseek-flash": "good",
    "moonshotai/Kimi-K3.1-Pro": "frontier",
    "meta-models/Muse-Glimmer-30B": "good",
    "Qwen/Qwen3.5-9B": "budget",
  },
};

export function getModelTier(
  taskType: TaskType,
  modelId: string,
): QualityTier | undefined {
  return TIERS[taskType][modelId];
}

export function meetsRequirement(
  tier: QualityTier,
  requirement: QualityRequirement,
): boolean {
  return TIER_RANK[tier] >= REQUIRED_MIN_RANK[requirement];
}

export function eligibleModels(
  taskType: TaskType,
  requirement: QualityRequirement,
): readonly ModelPrice[] {
  return MODEL_CATALOG.filter((model) => {
    const tier = getModelTier(taskType, model.id);
    return tier !== undefined && meetsRequirement(tier, requirement);
  });
}
