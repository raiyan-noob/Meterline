import { monthlyCost } from "@/lib/engine/cost";
import { ROUTING_SPLIT } from "@/lib/engine/levers/routing";
import type { LeverResult, LineCost, ModelOption } from "@/lib/engine/types";
import type { WorkloadLine } from "@/lib/intake/schema";
import { eligibleModels, getModelTier } from "@/lib/pricing/tiers";
import type {
  ModelPrice,
  Provider,
  QualityRequirement,
  QualityTier,
  TaskType,
} from "@/lib/types";

const TIER_RANK: Record<QualityTier, number> = {
  budget: 1,
  good: 2,
  frontier: 3,
};

const COST_EPSILON = 1e-9;

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI",
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: "chat",
  classification: "classification",
  summarisation: "summarisation",
  code: "code generation",
  rag: "RAG / Q&A",
  agentic: "agentic workflows",
};

const REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "frontier",
  good_enough: "good-enough",
  cheapest: "cheapest-that-works",
};

function formatJoin(parts: readonly string[]): string {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

function buildTradeoff(
  line: WorkloadLine,
  currentModel: ModelPrice,
  currentTier: QualityTier,
  candidate: ModelPrice,
  candidateTier: QualityTier,
): string {
  if (candidate.id === currentModel.id) {
    return "Current model — zero migration effort.";
  }

  const notes: string[] = [];

  if (candidate.provider === currentModel.provider) {
    notes.push(`Same provider (${PROVIDER_LABELS[candidate.provider]}, drop-in switch)`);
  } else {
    notes.push(`Switch to ${PROVIDER_LABELS[candidate.provider]}`);
  }

  if (TIER_RANK[candidateTier] < TIER_RANK[currentTier]) {
    notes.push(`steps down from ${currentTier} to ${candidateTier} tier — spot-check edge cases`);
  } else if (TIER_RANK[candidateTier] === TIER_RANK[currentTier]) {
    notes.push(`matches ${candidateTier} tier for ${TASK_LABELS[line.taskType]}`);
  } else {
    notes.push(`higher ${candidateTier} tier for ${TASK_LABELS[line.taskType]}`);
  }

  if (line.cachedPrefixShare > 0 && candidate.cachedInputPerM === null) {
    notes.push("no prompt caching");
  }
  if (line.batchableShare > 0 && candidate.batchDiscount === null) {
    notes.push("no text batch discount");
  }

  return `${notes.join("; ")}.`;
}

/**
 * Return up to 3 eligible model options for a workload line, ordered by monthly
 * cost ascending, including the cheapest same-provider alternative when the
 * overall cheapest option crosses providers.
 */
export function buildTopOptions(
  line: WorkloadLine,
  currentModel: ModelPrice,
  finalModel: ModelPrice,
  baselineCost: LineCost,
): readonly ModelOption[] {
  const currentTier = getModelTier(line.taskType, currentModel.id) ?? "good";

  const scored = eligibleModels(line.taskType, line.qualityRequirement)
    .map((model) => ({
      model,
      cost: monthlyCost(line, model),
      tier: getModelTier(line.taskType, model.id) ?? "budget",
    }))
    .sort((a, b) => {
      const diff = a.cost.total - b.cost.total;
      if (Math.abs(diff) > COST_EPSILON) return diff;
      if (a.model.id === finalModel.id) return -1;
      if (b.model.id === finalModel.id) return 1;
      if (a.model.id === currentModel.id) return -1;
      if (b.model.id === currentModel.id) return 1;
      return TIER_RANK[b.tier] - TIER_RANK[a.tier];
    });

  const picked: typeof scored = [];
  const seen = new Set<string>();

  const add = (entry: (typeof scored)[number] | undefined) => {
    if (!entry || seen.has(entry.model.id)) return;
    seen.add(entry.model.id);
    picked.push(entry);
  };

  // 1. Always include the recommended final model if eligible (or cheapest eligible).
  add(scored.find((s) => s.model.id === finalModel.id) ?? scored[0]);

  // 2. Include the next cheapest option.
  for (const s of scored) {
    if (picked.length >= 2) break;
    add(s);
  }

  // 3. If neither of the first two is on the user's current provider, surface the
  // cheapest eligible same-provider option as a lower-friction alternative.
  const hasSameProvider = picked.some(
    (s) => s.model.provider === currentModel.provider,
  );
  if (!hasSameProvider) {
    add(scored.find((s) => s.model.provider === currentModel.provider));
  }

  // Fill remaining slots up to 3 with the next cheapest eligible models.
  for (const s of scored) {
    if (picked.length >= 3) break;
    add(s);
  }

  picked.sort((a, b) => a.cost.total - b.cost.total);

  return picked.map((entry) => ({
    modelId: entry.model.id,
    displayName: entry.model.displayName,
    provider: entry.model.provider,
    tier: entry.tier,
    monthlyCost: entry.cost.total,
    monthlySavings: Math.max(0, baselineCost.total - entry.cost.total),
    tradeoff: buildTradeoff(
      line,
      currentModel,
      currentTier,
      entry.model,
      entry.tier,
    ),
    sourceUrl: entry.model.sourceUrl,
  }));
}

/**
 * Deterministic one-sentence explanation of the recommended change for a line.
 */
export function buildLineReason(
  line: WorkloadLine,
  currentModel: ModelPrice,
  finalModel: ModelPrice,
  routedSmallModel: ModelPrice | null,
  baselineCost: LineCost,
  optimisedCost: LineCost,
  levers: readonly LeverResult[],
): string {
  const downgrade = levers.find((l) => l.lever === "downgrade");
  const routing = levers.find((l) => l.lever === "routing");
  const caching = levers.find((l) => l.lever === "caching");
  const batch = levers.find((l) => l.lever === "batch");

  const savings = baselineCost.total - optimisedCost.total;
  const pct =
    baselineCost.total > COST_EPSILON
      ? Math.round((savings / baselineCost.total) * 100)
      : 0;

  if (savings <= 0.005 || !levers.some((l) => l.applied)) {
    return `${currentModel.displayName} is already well-matched for this ${TASK_LABELS[line.taskType]} workload with no meaningful self-serve savings left.`;
  }

  const extras: string[] = [];
  if (caching?.applied) extras.push("prompt caching");
  if (batch?.applied) {
    extras.push(
      finalModel.provider === "deepseek"
        ? "Off-Peak scheduling"
        : "batch pricing",
    );
  }

  if (downgrade?.applied) {
    const extrasClause =
      extras.length > 0 ? ` paired with ${formatJoin(extras)}` : "";
    return `Switching from ${currentModel.displayName} to ${finalModel.displayName} meets your ${REQUIREMENT_LABELS[line.qualityRequirement]} bar for ${TASK_LABELS[line.taskType]}${extrasClause}, cutting this line's spend by ${pct}%.`;
  }

  if (routing?.applied && routedSmallModel) {
    const splitPct = Math.round(ROUTING_SPLIT[line.taskType] * 100);
    const extrasClause =
      extras.length > 0 ? ` plus ${formatJoin(extras)}` : "";
    return `Keeping ${finalModel.displayName} for complex ${TASK_LABELS[line.taskType]} requests while routing ${splitPct}% of easy traffic to ${routedSmallModel.displayName}${extrasClause} trims spend by ${pct}%.`;
  }

  return `Staying on ${finalModel.displayName} and enabling ${formatJoin(extras)} cuts this line's spend by ${pct}% without switching models.`;
}
