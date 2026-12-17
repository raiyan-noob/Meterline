import type { IntakeLine, WorkloadLine } from "@/lib/intake/schema";
import { getModel, MODEL_CATALOG } from "@/lib/pricing/catalog";

export type MappedWorkloadLine = WorkloadLine & {
  inferred?: readonly string[];
};

const FALLBACK_MODEL_ID = MODEL_CATALOG[0]?.id ?? "gpt-6.3-astra";

/**
 * Convert validated `IntakeLine[]` from `/api/intake` into editable `WorkloadLine`
 * entries. When the intake LLM leaves `modelId: null` (no provider/model stated),
 * defaults to the first catalog model and marks `"modelId"` as inferred so the
 * review step prompts the user to select their real model.
 */
export function mapIntakeLinesToWorkload(
  intakeLines: readonly IntakeLine[],
): MappedWorkloadLine[] {
  return intakeLines.map((line) => {
    const inferred = new Set<string>(line.inferred);
    let modelId = line.modelId;

    if (!modelId || !getModel(modelId)) {
      modelId = FALLBACK_MODEL_ID;
      inferred.add("modelId");
    }

    return {
      label: line.label,
      modelId,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      cachedPrefixShare: line.cachedPrefixShare,
      batchableShare: line.batchableShare,
      inferred: inferred.size > 0 ? Array.from(inferred) : undefined,
    };
  });
}
