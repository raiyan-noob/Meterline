# Build Log

> Write each entry **at the end of that day**, honestly. Reviewers compare this with `git log`.
> Assumption: Day 1 = 2026-12-16 (brief window start), deadline 2026-12-22 11:59 PM IST. Adjust dates if your release date differs.

## Day 1 — 2026-12-16
**Hours worked:** 3

**Shipped today:**
- Scaffolded the Next.js 16 + TypeScript + Tailwind v4 + daisyUI 5 + Vitest repo (`raiyan-noob/Meterline`), added GitHub Actions CI (`lint`, `typecheck`, `test`), and renamed all references cleanly to Meterline.
- Provisioned Supabase (`meterline`, `us-east-1`), applied `supabase/migrations/0001_init.sql` (4 RLS-enabled tables + `hit_rate_limit` and `reserve_llm_budget` RPCs), created a sending-only Resend key, and live-tested the Google Gemini intake key (`gemini-3.5-flash-lite` with native `responseSchema` JSON output).
- Researched and documented official prices for 17 active models across 6 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Together AI) in `PRICING_SOURCES.md`, encoded `src/lib/pricing/catalog.ts`, and added `catalog.test.ts` (5 tests).
- Placed all 17 models across all 6 task types (102 placements) in `MODEL_TIERS.md` and encoded `src/lib/pricing/tiers.ts` + `tiers.test.ts` (4 tests).
- Pulled forward the first half of the pure cost engine (`src/lib/engine/types.ts`, `cost.ts` baseline + Haiku 5.5 >100k long-context tier, `levers/downgrade.ts`, and `levers/routing.ts` with documented per-task splits) with 15 engine tests (`25/25` tests passing).

**Learned:**
- Live-testing assumptions caught three real traps early: `gemini-2.5-flash` returns `404` for new API keys (switched to `gemini-3.5-flash-lite`); Together AI's 50% batch discount applies only to two audio ASR models while text LLMs run at standard rates (`batchDiscount: null`); DeepSeek's API serves only two active text models (`deepseek-v4-pro`, `deepseek-flash`), using 50% off-peak windows instead of a separate `/batches` endpoint.
- Scoring downgrades against each line's exact input/output token mix changes which model wins (`gpt-6-luna` wins input-heavy classification; `Qwen/Qwen3.5-9B` wins output-heavy).
- Supabase's current API keys use `SUPABASE_SECRET_KEY` (`sb_secret_...`), and revoking RPC `EXECUTE` from `public, anon, authenticated` still permits `service_role`.

**Stuck on:**
- Hit `404` on `gemini-2.5-flash` for a new API key before switching to `gemini-3.5-flash-lite`.
- Provider pricing pages (`openai.com`, `claude.com`, `mistral.ai`, `gemini.google`) lead with consumer/team seat plans rather than per-token API rates, requiring cross-checking each provider's developer docs to confirm exact API model IDs, cache-write rules, and batch discounts.
- Early setup snags with Next.js 16 + Vitest: `tsc --noEmit` failed on generated `LayoutProps` until `next typegen` was prepended to `typecheck`, and `vitest` required bumping `@types/node` to v22.

**Tomorrow:**
- Finish the rest of the cost engine: caching lever, batch lever, `calculate()` composer, no-double-count tests, top-3 recommendations & plain reasons, summary + savings bands, and sync `TESTS.md` + `ARCHITECTURE.md`.
- Start the workload input flow: build the multi-line workload form with `localStorage` persistence across reloads and a live client-side cost preview.

## Day 2 — 2026-12-17
**Hours worked:** 4

**Shipped today:**
- Finished the pure deterministic cost engine (`src/lib/engine/`): prompt caching lever (10-request Anthropic 5m write amortisation, `>= 1,000` req/mo threshold), batch/off-peak lever (per-provider `BATCH_STACKS_WITH_CACHING` stacking rules), `calculate()` composer in fixed `downgrade → routing → caching → batch` order (`ENGINE_VERSION = "1.0.0"`), no-double-count proof tests (`Σ lever.savings === baseline − final`), top-3 model comparison & plain-English reasons (`recommend.ts`), report totals & savings bands (`efficient` `< $50/mo`, `normal`, `high` `> $1,000/mo`) plus separate 20% committed capacity (`summary.ts`), and synced `ARCHITECTURE.md` + `TESTS.md`.
- Pulled forward the workload form & live preview: `useWorkload` hook with debounced `localStorage` persistence and Zod-guarded hydration, accessible daisyUI multi-line `WorkloadForm` + `WorkloadLineCard`, and instant client-side `CostPreview`.
- Built the full plain-English intake backend: `IntakeResponseSchema` + Markdown-fence-aware `parseIntakeResponse`, `server-only` Supabase admin, IP extraction, fail-closed `checkRateLimit`, and `$5/day`-clamped `reserveLlmBudget` helpers, dynamic catalog-injected `buildIntakeSystemPrompt()` + Gemini `responseSchema`, and `POST /api/intake` enforcing kill switch → `≤ 2,000` chars → hourly IP rate limit → daily spend cap → 8 s `AbortController` timeout → Zod validation.
- Built `PlainEnglishIntake` UI with live character counter, `inferred`-field badges, explicit user confirmation step before showing estimates, and clean fallback alerts to the manual form; verified `AI_INTAKE_ENABLED=false` end-to-end locally (`18` test files, `74/74` tests passing).
- Tested 8 messy plain-English inputs live against `gemini-3.5-flash-lite`, iterated the prompt from `v1` to `v2`, and logged every real breakage and verified fix in `PROMPTS.md`.

**Learned:**
- Live-testing messy inputs caught four real `v1` failures: a hallucinated `gemini-3.5-flash-lite` recommendation when the user asked for `"cheap"`, a 10× output-token slip (`4000` instead of `400` on RAG) caused by dense inline defaults, invented `10,000` monthly requests on vague descriptions, and 7.2–7.9 s latency dangerously close to our 8 s timeout.
- `gemini-3.5-flash-lite` rejects `thinkingConfig: { thinkingBudget: 0 }` with `HTTP 400`, while `thinkingConfig: { thinkingLevel: "MINIMAL" }` passed 8/8 messy inputs and dropped typical latency to 1.8–3.0 s.
- Under Next.js 16 `cacheComponents: true`, Route Handlers cannot export legacy `dynamic`/`runtime` configs; keeping the `AI_INTAKE_ENABLED` kill switch evaluated dynamically inside `/api/intake` avoids stale build-time flags.
- Guarding `src/lib/server/*` with `import "server-only"` prevents accidental client-bundle leaks while per-test `vi.mock("server-only", () => ({}))` keeps Vitest working alongside client hook tests.

**Stuck on:**
- Vitest initially failed on `src/lib/server/__tests__/helpers.test.ts` because `server-only` throws outside Next.js's `react-server` condition; resolved cleanly by mocking `"server-only"` inside server unit tests.
- React 19 ESLint `set-state-in-effect` flagged synchronous `localStorage` hydration in `useWorkload`; scheduling hydration via `queueMicrotask` cleared both the lint error and SSR hydration warnings.
- Hit two transient upstream Gemini `HTTP 503` responses during the first live eval pass, confirming in practice why `/api/intake` must fail fast to the manual form instead of retrying in a loop.

**Tomorrow:**
- Build the report saving, sharing, and lead-capture flow: `POST /api/reports` with server-side `calculate()` recompute, public `/r/[id]` report page (strictly querying `reports`, never `leads`) with per-line breakdown, top-3 table, lazy-loaded Recharts lever chart, and savings-band messaging.
- Add dynamic `opengraph-image.tsx` + `generateMetadata` + share buttons, wire `POST /api/leads` + Resend email delivery, deploy to Vercel, and begin real customer outreach/conversations.

## Day 3 — 2026-12-18
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 4 — 2026-12-19
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 5 — 2026-12-20
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 6 — 2026-12-21
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...
