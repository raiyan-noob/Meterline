# Architecture

> Draft written on Day 0 from the plan. Update it as the real implementation diverges — reviewers compare it to the code.

## System diagram

```mermaid
flowchart LR
  U[Visitor browser] -->|plain English| INTAKE["/api/intake (route handler)"]
  INTAKE --> RL[(Supabase: rate_limits + llm_usage)]
  INTAKE -->|JSON schema, 8s timeout| LLM[Intake LLM]
  INTAKE -->|Zod-validated lines or fallback| U
  U -->|reviewed workload| ENGINE_C["Cost engine (client, instant preview)"]
  U -->|save report| REPORTS["/api/reports"]
  REPORTS --> ENGINE_S["Cost engine (server, source of truth)"]
  REPORTS --> DB[(Supabase: reports)]
  U -->|email + optional fields| LEADS["/api/leads"]
  LEADS --> RL
  LEADS --> DB2[(Supabase: leads)]
  LEADS --> RESEND[Resend email]
  SHARE["/r/:id + opengraph-image"] --> DB
  X[X / Slack / HN unfurl] --> SHARE
```

## Data flow: plain English → report

1. User types a description (≤ 2,000 chars, enforced client and server).
2. `/api/intake`: IP rate-limit check → daily spend-cap check → LLM call with a JSON schema → `IntakeResponseSchema.safeParse` (Zod).
3. On success: lines returned with an `inferred` list per line. On any failure (timeout, HTTP error, invalid JSON, schema fail, cap hit, AI disabled) → `{ ok: false, reason }` and the UI opens the manual form with a message.
4. User reviews/edits; form state persists in `localStorage`.
5. Engine (pure TS in `src/lib/engine`) computes per-line baseline → levers → recommendations; preview is instant client-side.
6. "Save / share" → `/api/reports` re-validates input and **recomputes server-side**, stores `{workload, result, pricing_version, engine_version}`, returns a short id.
7. `/r/[id]` renders the report; `opengraph-image.tsx` renders a 1200×630 card with the savings figure.
8. Lead form → `leads` table (separate from `reports`, so the public page physically cannot leak email/company) → Resend email with the link.

## Cost engine: lever order & interaction rules

The cost engine (`src/lib/engine/`) is pure deterministic TypeScript with zero React, network, or database imports, so the exact same `calculate(workload)` function drives instant client-side previews and authoritative server-side recomputation. Full floating-point precision is preserved across levers to prevent cumulative rounding drift.

For each workload line (`calculateLine` in `src/lib/engine/calculate.ts`), levers execute sequentially on the **running** `LineCost`:

`baseline → downgrade → routing → caching → batch → committed capacity (20%, reported separately)`

Because every self-serve lever takes the previous lever's `after` cost as its `before` cost and reports `savings = before − after`, the telescoping sum `Σ lever.savings === baseline − optimised` holds identically (`src/lib/engine/__tests__/no-double-count.test.ts`).

1. **Baseline (`cost.ts`)** — `requestsPerMonth × (avgInputTokens · inputPerM + avgOutputTokens · outputPerM) / 1e6` at unoptimised list rates, switching automatically to `longContext` rates when `avgInputTokens` exceeds a model's threshold (`claude-haiku-5-5` > 100,000 tokens).
2. **Model downgrade (`levers/downgrade.ts`)** — runs **first** because replacing the model changes the price sheet for every subsequent lever. Evaluates `eligibleModels(taskType, qualityRequirement)` against the line's exact input/output token mix, breaking ties by `current model → same provider → higher tier`, and never recommends a model costing `>=` baseline.
3. **Easy-request routing (`levers/routing.ts`)** — runs **only when downgrade did not replace the model** (preventing double-counting). Routes a documented per-task share of simple requests (`ROUTING_SPLIT`) to the provider's smallest model while keeping complex requests on the primary model:
   - `classification`: **50%** (unambiguous high-confidence items handled by small model)
   - `chat`: **30%** (greetings, FAQs, simple follow-ups)
   - `summarisation`: **30%** (short, single-topic inputs)
   - `rag`: **25%** (single-hop verbatim fact lookups)
   - `code`: **15%** (syntax/boilerplate queries; multi-file work stays on primary)
   - `agentic`: **10%** (leaf tool calls only; planning stays on primary so errors don't compound)
4. **Prompt caching (`levers/caching.ts`)** — priced strictly on the **post-downgrade** active model(s) (and independently on each side of a routed split), so phantom caching savings on a replaced model can never appear. Requires `>= 1,000` requests/month (`MIN_REQUESTS_FOR_CACHING`) for TTL reuse. Where a provider charges a cache-write fee (Anthropic 5-minute TTL at `1.25×`), we amortise 1 write + 9 reads across `CACHE_WRITE_AMORTISATION_REQUESTS = 10` requests (`0.1 × write + 0.9 × read`). Models with `cachedInputPerM: null` yield `$0`.
5. **Batch / Off-Peak pricing (`levers/batch.ts`)** — discounts only `batchableShare` (traffic able to wait up to 24h). Stacking with cached input follows each provider's official documentation (`BATCH_STACKS_WITH_CACHING`):
   - **Stacks (`true`)**: OpenAI, Anthropic, Google Gemini, and DeepSeek (50% Off-Peak window) — all explicitly halve cached-input rates alongside uncached input and output.
   - **Conservative non-stacking (`false`)**: Mistral — batch docs confirm 50% off all models (`mistral-large-latest`), so we discount uncached input and output only without double-discounting cached input.
   - **No text batch discount (`null` → `$0`)**: Together AI — batch docs restrict 50% off to two audio ASR models; text chat models run at standard serverless rates.
6. **Committed capacity (`summary.ts`)** — Meterline's flat **20%** discount (`METERLINE_COMMITTED_DISCOUNT`) is computed on the remaining `optimisedMonthly` spend and stored in its own `committedCapacity` block (never added into `monthlySavings` or `leverTotals`). Report-level `savingsBand` classifies self-serve monthly savings into `efficient` (`< $50/mo`), `normal` (`$50–$1,000/mo`), or `high` (`> $1,000/mo`).

## Why this stack

- **Next.js App Router**: one deployable for UI, route handlers (server-only LLM key), and `opengraph-image` generation; SSR for share pages so unfurls work.
- **TypeScript + Zod**: one schema validates form input, LLM output and API payloads.
- **Tailwind + daisyUI**: accessible component classes, fast to theme, no prebuilt dashboard template.
- **Supabase**: real Postgres, SQL functions for atomic rate limiting, free tier.
- **Resend**: simple API, free tier, good DX. **Vercel**: zero-config Next.js hosting + preview deploys.

## Bounding LLM cost and latency

- Max input 2,000 chars; `maxOutputTokens` capped at 1,200 (`$0.005` conservative reservation per call on `gemini-3.5-flash-lite`).
- Rate limit: 5 intake calls / IP / hour (Postgres function, atomic).
- Daily cap: estimated cost per call logged in `llm_usage`; requests refused once `LLM_DAILY_CAP_USD` (4.50) is reached → manual form. Plus a provider-side budget limit as a second line of defence.
- 8 s timeout via `AbortController`; one call per request, no retries loops.
- Kill switch: `AI_INTAKE_ENABLED=false`.

## Scaling to 10,000 reports/day

TODO: e.g. Upstash/edge rate limiting, cache OG images by report id (immutable), queue Resend sends, partition/TTL on `rate_limits`, read replicas unnecessary (~0.1 writes/s), price catalog in DB with admin UI, monitoring on cap usage.
