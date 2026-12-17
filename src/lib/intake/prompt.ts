import { INFERABLE_FIELDS } from "@/lib/intake/schema";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type ModelPrice } from "@/lib/types";

/** Bump whenever the intake system prompt changes; tracked in PROMPTS.md. */
export const INTAKE_PROMPT_VERSION = "v2";

/** Maximum plain-English description length accepted by `/api/intake`. */
export const MAX_INTAKE_DESCRIPTION_CHARS = 2000;

/** Ordered list of catalog model IDs allowed in intake output. */
export const ALLOWED_MODEL_IDS: readonly string[] = MODEL_CATALOG.map(
  (model) => model.id,
);

/**
 * Render the allowed catalog models with provider, size tier, and display name
 * so the intake model can map loose phrases (e.g. "Claude Sonnet", "OpenAI flagship")
 * to exact catalog IDs without inventing unlisted strings.
 */
export function formatAllowedModels(
  catalog: readonly ModelPrice[] = MODEL_CATALOG,
): string {
  return catalog
    .map(
      (model) =>
        `- ${model.id} (${model.provider}, ${model.size} — ${model.displayName})`,
    )
    .join("\n");
}

/**
 * Build the plain-English intake system prompt (v2, mirrored in PROMPTS.md)
 * with current catalog model IDs and schema enums dynamically injected.
 */
export function buildIntakeSystemPrompt(
  catalog: readonly ModelPrice[] = MODEL_CATALOG,
): string {
  return [
    "You convert a user's description of their CURRENT LLM API usage into structured workload lines.",
    "Return ONLY JSON matching the provided schema. NEVER calculate costs and NEVER recommend or choose a new model.",
    "",
    "Rules:",
    '- One line per distinct workload (e.g. "support bot" and "nightly ticket tagging" are two lines). If ONE workload has a mix of live and offline/batch traffic (e.g. "half live, half nightly"), keep it as ONE line with a fractional batchableShare (e.g. 0.5) — do not split it.',
    '- modelId: extract ONLY the model the user currently uses, mapped to the closest exact id from ALLOWED_MODELS (e.g. "GPT-4o" -> openai flagship, "Opus" -> anthropic flagship, "Claude 3.5 Haiku" -> claude-haiku-5-5). NEVER pick a model just because the user says "cheap" or "fast". If no current model is named, or the user runs an unlisted/self-hosted platform (e.g. AWS Bedrock, local Llama), return null.',
    '- requestsPerMonth: integer >= 0. Convert per-day x30, per-week x4.3, "12.5k" = 12500, "2M/day" = 60000000. If request volume is not stated (e.g. only dollar spend or vague description), return 0 and explain what is missing in notes — do not invent a volume.',
    "- Exact fallback token estimates ONLY when tokens are not stated:",
    "  * chat: avgInputTokens 800, avgOutputTokens 300",
    "  * classification: avgInputTokens 400, avgOutputTokens 20",
    "  * summarisation: avgInputTokens 2000, avgOutputTokens 300",
    "  * code: avgInputTokens 1500, avgOutputTokens 600",
    "  * rag: avgInputTokens 3000, avgOutputTokens 400",
    "  * agentic: avgInputTokens 4000, avgOutputTokens 800",
    '- cachedPrefixShare (number 0..1): "long system prompt", "4-page policy prompt", or repeated context => 0.6; otherwise 0.',
    '- batchableShare (number 0..1): "nightly", "offline", "backfill", "async", "off-peak" => 1.0 (or stated fraction like 0.5 or 0.8); interactive/user-facing => 0.',
    `- taskType must be one of: ${TASK_TYPES.join(", ")}.`,
    `- qualityRequirement must be one of: ${QUALITY_REQUIREMENTS.join(", ")} (default "good_enough" unless the user signals "must stay frontier" -> "frontier" or "cheap"/"budget" -> "cheapest").`,
    `- inferred: list EVERY field you estimated, defaulted, or mapped from an older/generic name (including "modelId" when null or mapped from a legacy name, "requestsPerMonth" when 0, and shares estimated from wording). Use only: ${INFERABLE_FIELDS.join(", ")}.`,
    '- If the text is not about LLM API usage, return {"lines": [], "notes": "..."} explaining why.',
    "",
    "ALLOWED_MODELS:",
    formatAllowedModels(catalog),
  ].join("\n");
}

/**
 * Gemini-compatible `responseSchema` (OpenAPI 3.0 subset) mirroring
 * `IntakeResponseSchema` in `src/lib/intake/schema.ts`.
 */
export const INTAKE_RESPONSE_JSON_SCHEMA = {
  type: "OBJECT",
  properties: {
    lines: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          label: { type: "STRING" },
          modelId: {
            type: "STRING",
            nullable: true,
            enum: [...ALLOWED_MODEL_IDS],
          },
          requestsPerMonth: { type: "INTEGER" },
          avgInputTokens: { type: "INTEGER" },
          avgOutputTokens: { type: "INTEGER" },
          taskType: {
            type: "STRING",
            enum: [...TASK_TYPES],
          },
          qualityRequirement: {
            type: "STRING",
            enum: [...QUALITY_REQUIREMENTS],
          },
          cachedPrefixShare: { type: "NUMBER" },
          batchableShare: { type: "NUMBER" },
          inferred: {
            type: "ARRAY",
            items: {
              type: "STRING",
              enum: [...INFERABLE_FIELDS],
            },
          },
        },
        required: [
          "label",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "cachedPrefixShare",
          "batchableShare",
          "inferred",
        ],
      },
    },
    notes: { type: "STRING" },
  },
  required: ["lines", "notes"],
} as const;
