# Prompts

> The only LLM call in the app is plain-English intake (`/api/intake`). Cost math and recommendations are deterministic code. Keep every version of the prompt here, with what broke.

## Intake prompt — v1 (draft, Day 0)

**System:**

```text
You convert a user's description of their LLM API usage into structured workload lines.
Return ONLY JSON matching the provided schema. Do not calculate costs or recommend models.

Rules:
- One line per distinct workload (e.g. "support bot" and "nightly ticket tagging" are two lines).
- provider/model: map to the closest id from ALLOWED_MODELS. Phrases like "GPT-4-class" map to that
  provider's flagship. If no provider is given, leave model null.
- requestsPerMonth: convert per-day x30, per-week x4.3. "40k" = 40000.
- Token estimates if not stated: chat 800 in / 300 out; classification 400 in / 20 out;
  summarisation 2000 in / 300 out; code 1500 in / 600 out; RAG 3000 in / 400 out;
  agentic 4000 in / 800 out. "long system prompt" => cachedPrefixShare 0.6.
- batchableShare: "nightly", "offline", "backfill" => 1.0; user-facing => 0.
- qualityRequirement default "good_enough" unless the user signals otherwise.
- List every field you did not read directly from the text in "inferred".
- If the text is not about LLM usage, return {"lines": [], "notes": "..."}.

ALLOWED_MODELS: {{model_ids}}
```

**User:** `{{description}}` (≤ 2,000 chars)

## Output schema

Mirrors `IntakeResponseSchema` in `src/lib/intake/schema.ts` (Zod is the source of truth; JSON schema is generated from it).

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

TODO (defaults are explicit so output is reproducible; model ids constrained to the catalog; no math delegated to the LLM; …)

## What I tried that didn't work

TODO — log each failing input, the bad output, and the fix (feeds RETRO Q3).
