import { z } from "zod";
import { getModel } from "@/lib/pricing/catalog";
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

/** Valid field keys that the plain-English intake LLM may mark as inferred. */
export const INFERABLE_FIELDS = [
  "label",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "cachedPrefixShare",
  "batchableShare",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

/** One structured workload line returned by the plain-English intake LLM. */
export const IntakeLineSchema = WorkloadLineSchema.extend({
  modelId: z
    .string()
    .trim()
    .min(1)
    .nullable()
    .refine((id) => id === null || getModel(id) !== undefined, {
      message: "Model ID must be null or an allowed catalog model",
    }),
  inferred: z.array(z.enum(INFERABLE_FIELDS)).max(INFERABLE_FIELDS.length),
});
export type IntakeLine = z.infer<typeof IntakeLineSchema>;

/** Full JSON payload expected from `/api/intake` LLM output. */
export const IntakeResponseSchema = z.object({
  lines: z.array(IntakeLineSchema).max(20),
  notes: z.string().max(500),
});
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export type ParseIntakeResult =
  | { ok: true; data: IntakeResponse }
  | { ok: false; reason: string };

const CODE_FENCE_RE = /^```(?:json)?\s*([\s\S]*?)\s*```$/i;

function stripMarkdownFence(text: string): string {
  const trimmed = text.trim();
  const match = CODE_FENCE_RE.exec(trimmed);
  return match ? match[1].trim() : trimmed;
}

/**
 * Validate raw LLM output (JSON string, markdown-fenced JSON string, or parsed
 * object) against `IntakeResponseSchema`. Never throws.
 */
export function parseIntakeResponse(raw: unknown): ParseIntakeResult {
  let candidate: unknown = raw;

  if (typeof raw === "string") {
    const cleaned = stripMarkdownFence(raw);
    if (!cleaned) {
      return { ok: false, reason: "Model returned an empty response." };
    }
    try {
      candidate = JSON.parse(cleaned);
    } catch {
      return { ok: false, reason: "Model returned invalid JSON." };
    }
  }

  if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
    return { ok: false, reason: "Model response must be a JSON object." };
  }

  const parsed = IntakeResponseSchema.safeParse(candidate);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.length ? `${first.path.join(".")}: ` : "";
    return {
      ok: false,
      reason: `Schema validation failed (${path}${first?.message ?? "invalid structure"}).`,
    };
  }

  // Deduplicate `inferred` entries while preserving order.
  const data: IntakeResponse = {
    notes: parsed.data.notes,
    lines: parsed.data.lines.map((line) => ({
      ...line,
      inferred: Array.from(new Set(line.inferred)),
    })),
  };

  return { ok: true, data };
}
