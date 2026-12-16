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

## Cost engine: lever order

`baseline → downgrade → routing → caching → batch → committed capacity (20%, shown separately)`

Each lever operates on the output of the previous one and reports `before − after`. Therefore Σ lever savings = baseline − final, by construction, and a test asserts it. Caching/batch are priced on the **final** model, so savings on a replaced model can't appear. TODO: explain routing split assumptions and caching+batch stacking per provider.

## Why this stack

- **Next.js App Router**: one deployable for UI, route handlers (server-only LLM key), and `opengraph-image` generation; SSR for share pages so unfurls work.
- **TypeScript + Zod**: one schema validates form input, LLM output and API payloads.
- **Tailwind + daisyUI**: accessible component classes, fast to theme, no prebuilt dashboard template.
- **Supabase**: real Postgres, SQL functions for atomic rate limiting, free tier.
- **Resend**: simple API, free tier, good DX. **Vercel**: zero-config Next.js hosting + preview deploys.

## Bounding LLM cost and latency

- Max input 2,000 chars; `max_output_tokens` capped (~800).
- Rate limit: 5 intake calls / IP / hour (Postgres function, atomic).
- Daily cap: estimated cost per call logged in `llm_usage`; requests refused once `LLM_DAILY_CAP_USD` (4.50) is reached → manual form. Plus a provider-side budget limit as a second line of defence.
- 8 s timeout via `AbortController`; one call per request, no retries loops.
- Kill switch: `AI_INTAKE_ENABLED=false`.

## Scaling to 10,000 reports/day

TODO: e.g. Upstash/edge rate limiting, cache OG images by report id (immutable), queue Resend sends, partition/TTL on `rate_limits`, read replicas unnecessary (~0.1 writes/s), price catalog in DB with admin UI, monitoring on cap usage.
