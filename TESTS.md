# Tests

Run everything: `npm test` (Vitest). Watch mode: `npm run test:watch`. CI runs lint, type-check and tests on every push to `main` (`.github/workflows/ci.yml`).

> Update this table as tests are written. Minimum: 8 tests, ≥ 5 cost engine (incl. double-counting), ≥ 2 LLM output validation.

| # | File | Covers | Status |
|---|---|---|---|
| 1 | `src/lib/engine/__tests__/baseline.test.ts` | Monthly cost = requests × (in·p_in + out·p_out) / 1M, zero-volume cases, Haiku 5.5 >100k long-context tier, unoptimised baseline isolation | passing |
| 2 | `src/lib/engine/__tests__/downgrade.test.ts` | Picks cheapest eligible model for exact token mix, respects `frontier` requirement, keeps already-cheapest model, never increases spend | passing |
| 11 | `src/lib/engine/__tests__/routing.test.ts` | Routes documented per-task easy share to provider's small model only when not downgraded; skips small models & zero volume | passing |
| 3 | `src/lib/engine/__tests__/no-double-count.test.ts` | Strict lever chaining & exact Σ lever savings = baseline − final across multi-line workloads, zero phantom caching on replaced models, downgrade/routing mutual exclusion, committed capacity kept separate | passing |
| 4 | `src/lib/engine/__tests__/caching.test.ts` | Cache read pricing, Anthropic 10-request write amortisation, models without caching, low-volume/zero-prefix guards, mixed routed traffic | passing |
| 5 | `src/lib/engine/__tests__/batch.test.ts` | Partial deferrable share math, Together `batchDiscount: null` ($0), OpenAI stacking vs Mistral non-stacking after caching, DeepSeek Off-Peak | passing |
| 12 | `src/lib/engine/__tests__/recommend.test.ts` | Top-3 eligible model comparison (with same-provider alternative & caching/batch trade-offs) and single-sentence reasons across all lever combinations | passing |
| 6 | `src/lib/engine/__tests__/efficient.test.ts` | Already-optimal workload yields $0 + `efficient` band, small savings `<$50/mo`, exact `$50`/`$1,000` band boundaries, high-savings annual totals, zero-spend `NaN` safety | passing |
| 7 | `src/lib/intake/__tests__/schema.test.ts` | Valid LLM JSON parses; inferred fields preserved | planned |
| 8 | `src/lib/intake/__tests__/schema-invalid.test.ts` | Rejects negative tokens, unknown task type, shares > 1, missing fields | planned |
| 9 | `src/lib/pricing/__tests__/catalog.test.ts` | 6 providers (flagship/mid/small; DeepSeek flagship+small), unique IDs, positive/consistent prices, source URLs & dates, lookup helpers | passing |
| 10 | `src/lib/pricing/__tests__/tiers.test.ts` | Full 6 × 17 tier coverage with zero orphans, `meetsRequirement` matrix, within-provider monotonicity, task-specific tiering | passing |
| 0 | `src/lib/__tests__/smoke.test.ts` | Setup smoke test (keeps CI green on Day 0; delete later) | passing |
