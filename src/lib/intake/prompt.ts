import { INFERABLE_FIELDS } from "@/lib/intake/schema";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type ModelPrice } from "@/lib/types";

/** Bump whenever the intake system prompt changes; tracked in PROMPTS.md. */
export const INTAKE_PROMPT_VERSION = "v1";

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
 * Build the plain-English intake system prompt (v1, mirrored in PROMPTS.md)
 * with current catalog model IDs and schema enums dynamically injected.
 */
export function buildIntakeSystemPrompt(
  catalog: readonly ModelPrice[] = MODEL_CATALOG,
): string {
  return [
    "You convert a user's description of their LLM API usage into structured workload lines.",
    "Return ONLY JSON matching the provided schema. Do not calculate costs or recommend models.",
    "",
    "Rules:",
    '- One line per distinct workload (e.g. "support bot" and "nightly ticket tagging" are two lines).',
    '- modelId: map to the closest exact id from ALLOWED_MODELS. Phrases like "GPT-4-class" or "OpenAI flagship" map to that provider\'s flagship id. If no provider/model is given or it is not in ALLOWED_MODELS, return null.',
    '- requestsPerMonth: integer >= 0. Convert per-day x30, per-week x4.3. "40k" = 40000.',
    '- Token estimates if not stated: chat 800 in / 300 out; classification 400 in / 20 out; summarisation 2000 in / 300 out; code 1500 in / 600 out; rag 3000 in / 400 out; agentic 4000 in / 800 out. "long system prompt" or repeated instructions => cachedPrefixShare 0.6; otherwise 0.',
    '- batchableShare: "nightly", "offline", "backfill", "async batch" => 1.0; interactive/user-facing => 0.',
    `- taskType must be one of: ${TASK_TYPES.join(", ")}.`,
    `- qualityRequirement must be one of: ${QUALITY_REQUIREMENTS.join(", ")} (default "good_enough" unless the user signals otherwise).`,
    `- inferred: list every field name you estimated rather than read directly from the text, using only: ${INFERABLE_FIELDS.join(", ")}.`,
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
