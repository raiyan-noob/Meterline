import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/types";

/** One workload line, shared by the manual form, the intake API and the engine. */
export const WorkloadLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(0).max(1_000_000_000),
  avgInputTokens: z.number().int().min(0).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(200_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(20),
});
export type Workload = z.infer<typeof WorkloadSchema>;

// Day 3: add IntakeResponseSchema (LLM output: nullable modelId + `inferred` field list)
// and a `parseIntakeResponse(raw: unknown)` helper that never throws.
