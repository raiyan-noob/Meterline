# Prompts

> The only LLM call in the app is plain-English intake (`/api/intake`). Cost math and recommendations are deterministic code. Keep every version of the prompt here, with what broke.

## Intake prompt — v1 (implemented in `src/lib/intake/prompt.ts`)

**System (`buildIntakeSystemPrompt()`):**

```text
You convert a user's description of their LLM API usage into structured workload lines.
Return ONLY JSON matching the provided schema. Do not calculate costs or recommend models.

Rules:
- One line per distinct workload (e.g. "support bot" and "nightly ticket tagging" are two lines).
- modelId: map to the closest exact id from ALLOWED_MODELS. Phrases like "GPT-4-class" or "OpenAI flagship" map to that provider's flagship id. If no provider/model is given or it is not in ALLOWED_MODELS, return null.
- requestsPerMonth: integer >= 0. Convert per-day x30, per-week x4.3. "40k" = 40000.
- Token estimates if not stated: chat 800 in / 300 out; classification 400 in / 20 out; summarisation 2000 in / 300 out; code 1500 in / 600 out; rag 3000 in / 400 out; agentic 4000 in / 800 out. "long system prompt" or repeated instructions => cachedPrefixShare 0.6; otherwise 0.
- batchableShare: "nightly", "offline", "backfill", "async batch" => 1.0; interactive/user-facing => 0.
- taskType must be one of: chat, classification, summarisation, code, rag, agentic.
- qualityRequirement must be one of: frontier, good_enough, cheapest (default "good_enough" unless the user signals otherwise).
- inferred: list every field name you estimated rather than read directly from the text, using only: label, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, cachedPrefixShare, batchableShare.
- If the text is not about LLM API usage, return {"lines": [], "notes": "..."} explaining why.

ALLOWED_MODELS:
- <id> (<provider>, <size> — <displayName>)  # dynamically injected from MODEL_CATALOG
```

**User:** `{{description}}` (≤ 2,000 chars)

## Output schema

Mirrors `IntakeResponseSchema` in `src/lib/intake/schema.ts` (Zod is the runtime validator; `INTAKE_RESPONSE_JSON_SCHEMA` in `src/lib/intake/prompt.ts` supplies the matching Gemini `responseSchema` with enum-constrained `modelId`, `taskType`, `qualityRequirement`, and `inferred`).

```json
{
  "lines": [{
    "label": "string",
    "modelId": "string | null",
    "requestsPerMonth": "integer >= 0",
    "avgInputTokens": "integer >= 0",
    "avgOutputTokens": "integer >= 0",
    "taskType": "chat | classification | summarisation | code | rag | agentic",
    "qualityRequirement": "frontier | good_enough | cheapest",
    "cachedPrefixShare": "number 0..1",
    "batchableShare": "number 0..1",
    "inferred": ["field names"]
  }],
  "notes": "string"
}
```

## Why it's written this way

- **Catalog-injected IDs with provider/size context:** `ALLOWED_MODELS` is built dynamically from `MODEL_CATALOG` so the prompt never drifts from the priced catalog, and pairing each ID with `(provider, size — displayName)` lets the model map loose descriptions like "OpenAI flagship" or "Claude Sonnet" without hallucinating deprecated IDs.
- **Explicit fallback defaults:** Specifying concrete token counts per `taskType`, `cachedPrefixShare` (`0.6` vs `0`), and `batchableShare` (`1.0` vs `0`) makes extraction deterministic and inspectable instead of letting the model invent arbitrary numbers.
- **No math or advice in the LLM:** The prompt forbids cost math and model recommendations so all financial numbers come strictly from the tested pure engine (`src/lib/engine/`).
- **Mandatory `inferred` audit trail:** Every estimated field must be listed in `inferred` (validated against `INFERABLE_FIELDS`) so the review UI can badge guesses before the user calculates savings.
- **Graceful off-topic handling:** Non-LLM input maps cleanly to `{"lines": [], "notes": "..."}` rather than forced bogus rows.

## What I tried that didn't work

TODO — log each failing input, the bad output, and the fix (feeds RETRO Q3).
