import { monthlyCost } from "@/lib/engine/cost";
import type { LeverResult, LineCost } from "@/lib/engine/types";
import type { WorkloadLine } from "@/lib/intake/schema";
import { smallestModel } from "@/lib/pricing/catalog";
import type { ModelPrice, TaskType } from "@/lib/types";

const COST_EPSILON = 1e-9;

/**
 * Assumed fraction of requests per task type simple enough to route to the
 * provider's small model while leaving harder traffic on the primary model.
 */
export const ROUTING_SPLIT: Record<TaskType, number> = {
  // ~50% of tagging/extraction items are unambiguous, high-confidence cases
  // that a small model classifies reliably before escalating edge cases.
  classification: 0.5,
  // ~30% of chat turns are greetings, FAQs, or simple follow-ups that do not
  // need flagship reasoning.
  chat: 0.3,
  // ~30% of summarisation jobs are short, single-topic threads or tickets where
  // a small model preserves key facts cleanly.
  summarisation: 0.3,
  // ~25% of RAG queries are single-hop fact lookups whose answer appears
  // verbatim in the top retrieved chunk.
  rag: 0.25,
  // Only ~15% of coding prompts are boilerplate, syntax, or formatting lookups;
  // multi-file reasoning stays on the primary model.
  code: 0.15,
  // Only ~10% of agentic steps are simple leaf actions or status checks;
  // multi-step planning stays on the primary model to avoid compounding errors.
  agentic: 0.1,
};

/** Short human-readable rationale for each assumed routing split (shown in UI/docs). */
export const ROUTING_RATIONALE: Record<TaskType, string> = {
  classification:
    "roughly half of classification inputs are straightforward, high-confidence cases",
  chat: "about 30% of chat turns are greetings, FAQs, or simple follow-ups",
  summarisation:
    "around 30% of summaries cover short, single-topic inputs",
  rag: "about a quarter of RAG queries are single-hop verbatim lookups",
  code: "roughly 15% of coding prompts are simple syntax or boilerplate questions",
  agentic:
    "only ~10% of agentic turns are simple leaf tool calls; planning stays on the primary model",
};

export interface RoutingOutcome {
  cost: LineCost;
  routedSmallModel: ModelPrice | null;
  routedShare: number;
  lever: LeverResult;
}

/**
 * Apply easy-request routing to the provider's small model.
 * Only runs when the downgrade lever did NOT already replace the model, so
 * savings from moving to a cheaper model are never double-counted.
 */
export function applyRoutingLever(
  line: WorkloadLine,
  activeModel: ModelPrice,
  currentCost: LineCost,
  downgraded: boolean,
): RoutingOutcome {
  if (downgraded) {
    return {
      cost: currentCost,
      routedSmallModel: null,
      routedShare: 0,
      lever: {
        lever: "routing",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: "Skipped: workload was already moved to a cheaper model by the downgrade lever.",
      },
    };
  }

  const smallModel = smallestModel(activeModel.provider);

  if (activeModel.size === "small" || smallModel.id === activeModel.id) {
    return {
      cost: currentCost,
      routedSmallModel: null,
      routedShare: 0,
      lever: {
        lever: "routing",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: `Skipped: ${activeModel.displayName} is already ${activeModel.provider}'s smallest model.`,
      },
    };
  }

  const split = ROUTING_SPLIT[line.taskType];
  const smallFullCost = monthlyCost(line, smallModel);

  const afterCost: LineCost = {
    input: currentCost.input * (1 - split) + smallFullCost.input * split,
    cachedInput:
      currentCost.cachedInput * (1 - split) + smallFullCost.cachedInput * split,
    output: currentCost.output * (1 - split) + smallFullCost.output * split,
    total: 0,
  };
  afterCost.total = afterCost.input + afterCost.cachedInput + afterCost.output;

  if (afterCost.total >= currentCost.total - COST_EPSILON) {
    return {
      cost: currentCost,
      routedSmallModel: null,
      routedShare: 0,
      lever: {
        lever: "routing",
        applied: false,
        before: currentCost.total,
        after: currentCost.total,
        savings: 0,
        note: `Skipped: routing to ${smallModel.displayName} does not reduce cost for this workload.`,
      },
    };
  }

  const pct = Math.round(split * 100);
  const savings = currentCost.total - afterCost.total;

  return {
    cost: afterCost,
    routedSmallModel: smallModel,
    routedShare: split,
    lever: {
      lever: "routing",
      applied: true,
      before: currentCost.total,
      after: afterCost.total,
      savings,
      note: `Route ${pct}% of easy ${line.taskType} requests to ${smallModel.displayName} (${ROUTING_RATIONALE[line.taskType]}).`,
    },
  };
}
