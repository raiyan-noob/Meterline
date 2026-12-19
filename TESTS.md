# Tests

## How to run

```bash
npm test                                          # Run all unit tests once (Vitest)
npx vitest run src/lib/engine/__tests__/no-double-count.test.ts  # Run a single test file
npm run test:watch                                # Interactive watch mode
npm run test:coverage                             # Run with V8 coverage over src/lib/**
```

GitHub Actions CI (`.github/workflows/ci.yml`) runs `npm run lint`, `npm run typecheck`, and `npm test` on every push and pull request to `main`.

## Automated test suite

Current status: **27 test files, 106 passing tests**.

### Cost engine (`src/lib/engine/__tests__/`) — 9 files, 41 tests

| # | File | Tests | What it covers | Status |
|---|---|---:|---|---|
| 1 | `src/lib/engine/__tests__/baseline.test.ts` | 5 | Hand-calculated `requests × (in·p_in + out·p_out) / 1M`, zero-volume edge cases, Claude Haiku 5.5 `> 100k` long-context step-up boundary, and isolation from caching/batch shares | passing |
| 2 | `src/lib/engine/__tests__/downgrade.test.ts` | 5 | Cheapest eligible model for the line's exact input/output token mix, strict `frontier` tier enforcement, same-provider tie-breaking, already-cheapest no-op, and never recommending a cost increase | passing |
| 3 | `src/lib/engine/__tests__/routing.test.ts` | 5 | Per-task `ROUTING_SPLIT` easy-traffic share to the provider's small model when not downgraded, skip-after-downgrade, skip-on-small-model, zero-volume guard, and rationale coverage | passing |
| 4 | `src/lib/engine/__tests__/caching.test.ts` | 5 | Cached-read pricing, Anthropic 10-request 5m cache-write amortisation, models without caching (`$0`), `< 1,000` req/mo and `0%` prefix guards, and independent pricing across routed traffic splits | passing |
| 5 | `src/lib/engine/__tests__/batch.test.ts` | 5 | Discount strictly on `batchableShare`, Together AI `batchDiscount: null` (`$0`), OpenAI confirmed batch+cache stacking vs. Mistral conservative non-stacking, and DeepSeek 50% Off-Peak messaging | passing |
| 6 | `src/lib/engine/__tests__/no-double-count.test.ts` | 4 | Strict chaining (`lever[i].after === lever[i+1].before`) and exact `Σ lever.savings === baseline − final` across a 4-line mixed workload, zero phantom caching savings on replaced models, downgrade/routing mutual exclusion, and Meterline's 20% committed capacity kept separate | passing |
| 7 | `src/lib/engine/__tests__/recommend.test.ts` | 4 | Top-3 sorted eligible model comparison (surfacing a same-provider option and missing caching/batch trade-offs) plus deterministic single-sentence plain-English reasons | passing |
| 8 | `src/lib/engine/__tests__/efficient.test.ts` | 5 | Already-optimal workload returning `$0` savings + `"efficient"` band, small savings `< $50/mo`, exact `$50` and `$1,000` band boundaries, high-savings (`> $1,000/mo`) annual math, and zero-spend `NaN` safety | passing |
| 9 | `src/lib/engine/__tests__/priceAlerts.test.ts` | 3 | Re-runs saved workloads against current catalog prices, skips unchanged versions and trivial `< $5` deltas, and flags material price drops for alert emails | passing |

### Pricing & quality tiers (`src/lib/pricing/__tests__/`) — 2 files, 9 tests

| # | File | Tests | What it covers | Status |
|---|---|---:|---|---|
| 10 | `src/lib/pricing/__tests__/catalog.test.ts` | 5 | All 6 providers and size coverage (flagship/mid/small; DeepSeek flagship+small), unique IDs, positive & coherent prices/discounts, `https://` `sourceUrl` + ISO `checkedAt` dates, and lookup helpers | passing |
| 11 | `src/lib/pricing/__tests__/tiers.test.ts` | 4 | Complete 6 × 17 per-task tier coverage with zero orphan IDs, full 9-case `meetsRequirement` matrix, within-provider monotonicity (`flagship >= mid >= small`), and task-specific tier differentiation | passing |

### Workload, intake, server & API tests

| # | File | Tests | What it covers | Status |
|---|---|---:|---|---|
| 12 | `src/lib/__tests__/smoke.test.ts` | 1 | `WorkloadLineSchema` baseline Zod validation | passing |
| 13 | `src/hooks/__tests__/useWorkload.test.ts` | 3 | `localStorage` workload serialization round-trip (with `inferred` markers) and safe Zod rejection of corrupt JSON, invalid bounds, and unknown catalog models | passing |
| 14 | `src/lib/intake/__tests__/schema.test.ts` | 4 | Valid multi-line LLM JSON, `inferred` preservation & deduplication, Markdown-fenced (` ```json ` / ` ``` `) JSON, `modelId: null`, and empty-lines non-LLM responses | passing |
| 15 | `src/lib/intake/__tests__/schema-invalid.test.ts` | 5 | Rejects negative/fractional tokens & requests, unknown task/quality/inferred enums, shares outside `0..1`, missing fields, hallucinated model IDs, and garbage/empty/non-object payloads without throwing | passing |
| 16 | `src/lib/intake/__tests__/prompt.test.ts` | 2 | Verifies `buildIntakeSystemPrompt()` injects every `MODEL_CATALOG` ID and enum with no leftover placeholders, and `INTAKE_RESPONSE_JSON_SCHEMA` stays in sync with catalog/Zod enums | passing |
| 17 | `src/lib/intake/__tests__/toWorkload.test.ts` | 3 | Maps validated `IntakeLine[]` into editable workload lines, filling fallback catalog model + `"modelId"` inferred marker when `modelId` is `null` | passing |
| 18 | `src/lib/intake/__tests__/csvImport.test.ts` | 3 | Parses OpenAI & Anthropic usage CSV exports, normalizes cached/uncached tokens, scales partial-month spans to 30 days, maps legacy models, and validates the bundled sample CSV | passing |
| 19 | `src/lib/server/__tests__/helpers.test.ts` | 3 | Client IP header precedence & length sanitization, `$5/day` hard LLM spend-cap clamping, and positive integer env parsing | passing |
| 20 | `src/lib/server/__tests__/reports.test.ts` | 3 | Validates report ID format guard, proves `getReportById()` queries only `reports` (never `leads`), and handles missing rows as `null` | passing |
| 21 | `src/lib/server/__tests__/email.test.ts` | 3 | Verifies `sendReportLinkEmail()` skips safely when `RESEND_API_KEY` is missing, sends HTML+text report link via Resend, and never throws on API/network failures | passing |
| 22 | `src/lib/server/__tests__/request.test.ts` | 4 | Enforces API JSON body byte limits (`413` on oversized `Content-Length` or streamed payloads) and safe `400` rejection on malformed JSON | passing |
| 23 | `src/app/api/intake/__tests__/route.test.ts` | 6 | Enforces `/api/intake` gate order (kill switch → length cap → rate limit → budget reserve → Gemini JSON schema + 8 s abort timeout → Zod validation) and safe error messages | passing |
| 24 | `src/app/api/reports/__tests__/route.test.ts` | 4 | Validates workload & catalog model IDs (`400`), enforces hourly IP rate limit (`429`/`503`), proves authoritative server-side `calculate()` recompute ignoring tampered fields (`201 { id }`), and hides DB error internals (`500`) | passing |
| 25 | `src/app/r/[id]/__tests__/metadata.test.ts` | 3 | Verifies `/r/[id]` `generateMetadata` (Open Graph + `twitter:card=summary_large_image`, no shadowed `images`, `noindex` on missing IDs) and `1200×630` PNG `opengraph-image.tsx` responses | passing |
| 26 | `src/app/api/leads/__tests__/route.test.ts` | 6 | Validates `/api/leads` Zod schema (`400`), silent honeypot suppression (`200`), hourly IP rate limit (`429`/`503`), normalized DB insert + Resend email (`201`), resilient `201` when email fails, and safe DB-error handling (`500`) | passing |
| 27 | `src/app/api/alerts/price-change/__tests__/route.test.ts` | 3 | Enforces Bearer `ALERTS_CRON_SECRET` (`401`), supports `dryRun` preview without emailing, and emails only subscribers with materially changed saved reports | passing |
