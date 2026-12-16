# Pricing Sources

> **Every price in `src/lib/pricing/catalog.ts` traces directly to an official provider page listed below.** No third-party aggregators were used. All token prices are in **USD per 1M tokens**, checked on **2026-12-16**.

## OpenAI
- `gpt-6.3-astra` (GPT-6.3 Astra — flagship): input $8.00 / output $40.00 per 1M tokens — https://openai.com/business/pricing/#api — checked 2026-12-16
- `gpt-6.2-sol` (GPT-6.2 Sol — mid-tier): input $2.00 / output $10.00 per 1M tokens — https://openai.com/business/pricing/#api — checked 2026-12-16
- `gpt-6-luna` (GPT-6 Luna — smallest): input $0.10 / output $0.50 per 1M tokens — https://openai.com/business/pricing/#api — checked 2026-12-16
- Prompt caching (cached input read, no separate write fee): `gpt-6.3-astra` $0.40 / `gpt-6.2-sol` $0.10 / `gpt-6-luna` $0.01 per 1M tokens — https://openai.com/business/pricing/#api — checked 2026-12-16
- Batch API: 50% off input, cached input, and output tokens (`gpt-6.3-astra` $4.00 in / $0.20 cached / $20.00 out; `gpt-6.2-sol` $1.00 in / $0.05 cached / $5.00 out; `gpt-6-luna` $0.05 in / $0.005 cached / $0.25 out) — https://openai.com/business/pricing/#api — checked 2026-12-16

## Anthropic
- `claude-fable-5-2` (Claude Fable 5.2 — flagship): input $8.00 / output $40.00 per 1M tokens — https://claude.com/pricing#api — checked 2026-12-16
- `claude-sonnet-5-5` (Claude Sonnet 5.5 — mid-tier): input $2.00 / output $10.00 per 1M tokens — https://claude.com/pricing#api — checked 2026-12-16
- `claude-haiku-5-5` (Claude Haiku 5.5 — smallest, prompts <= 100k tokens): input $0.10 / output $0.50 per 1M tokens (prompts > 100k tokens: input $0.50 / output $2.50 per 1M tokens) — https://claude.com/pricing#api — checked 2026-12-16
- Prompt caching (5-minute TTL write 1.25x / read): `claude-fable-5-2` write $10.00 / read $0.20 per 1M tokens; `claude-sonnet-5-5` write $2.50 / read $0.10 per 1M tokens; `claude-haiku-5-5` (<= 100k) write $0.125 / read $0.01 per 1M tokens (> 100k: write $0.625 / read $0.05) — https://platform.claude.com/docs/en/about-claude/pricing#prompt-caching — checked 2026-12-16
- Message Batches API: 50% off input and output tokens (`claude-fable-5-2` $4.00 / $20.00; `claude-sonnet-5-5` $1.00 / $5.00; `claude-haiku-5-5` <= 100k $0.05 / $0.25), stacking with prompt caching multipliers — https://platform.claude.com/docs/en/about-claude/pricing#batch-processing — checked 2026-12-16

## Google (Gemini)
- `gemini-4-carbon` (Gemini 4 Carbon — flagship, Paid Standard): input $4.00 / output $20.00 per 1M tokens (includes thinking tokens) — https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon — checked 2026-12-16
- `gemini-4-hydrogen` (Gemini 4 Hydrogen — mid-tier, Paid Standard): input $1.50 / output $7.50 per 1M tokens (includes thinking tokens) — https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen — checked 2026-12-16
- `gemini-3.5-flash-lite` (Gemini 3.5 Flash-Lite — smallest current-gen, Paid Standard): input $0.30 / output $2.50 per 1M tokens (includes thinking tokens) — https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite — checked 2026-12-16
- Context caching: `gemini-4-carbon` implicit read $0.20 per 1M tokens ($0 write fee through 2027-01-11); `gemini-4-hydrogen` implicit read $0.075 per 1M tokens ($0 write fee through 2027-01-11); `gemini-3.5-flash-lite` read $0.03 per 1M tokens + storage $1.00 per 1M tokens/hour — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch API: 50% off standard input, output, and cached-input rates (`gemini-4-carbon` $2.00 in / $0.10 cached / $10.00 out; `gemini-4-hydrogen` $0.75 in / $0.0375 cached / $3.75 out; `gemini-3.5-flash-lite` $0.15 in / $0.015 cached / $1.25 out) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral
- `mistral-large-latest` (Mistral Large 4, `mistral-large-4` — flagship): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- `mistral-small-latest` (Mistral Small 4, `mistral-small-2603` — mid-tier): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- `ministral-3b-latest` (Ministral 3 3B, `ministral-3b-2512` — smallest): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Prompt caching (cached input): `mistral-large-latest` read $0.07 per 1M tokens (no separate write charge listed); not offered (`-`) for `mistral-small-latest` or `ministral-3b-latest` (engine treats caching as unavailable for those two) — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Batch API: 50% off across all models — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-16

## DeepSeek
- `deepseek-v4-pro` (DeepSeek-V4-Pro-0813 — flagship, Peak list rate): input (cache miss) $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- `deepseek-flash` (DeepSeek-V4.1-Flash-1214 — smallest/fast, Peak list rate): input (cache miss) $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- Prompt caching (automatic on-disk KV cache, no write surcharge): `deepseek-v4-pro` cache hit $0.044 per 1M tokens (Peak) / $0.022 (Off-Peak); `deepseek-flash` cache hit $0.006 per 1M tokens (Peak) / $0.003 (Off-Peak) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- Off-Peak / deferrable discount (50% off): `deepseek-v4-pro` $0.66 in / $0.022 cached / $1.98 out; `deepseek-flash` $0.15 in / $0.003 cached / $0.60 out outside 01:00–04:00 and 06:00–10:00 UTC Mon–Fri (all weekends and Chinese public holidays are Off-Peak) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16

## Together AI (open-weight models on a hosted provider)
- `moonshotai/Kimi-K3.1-Pro` (Kimi K3.1 Pro, 3T MoE — flagship open-weight): input $2.00 / output $10.00 per 1M tokens — https://www.together.ai/models/kimi-k3-1-pro and https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- `meta-models/Muse-Glimmer-30B` (Meta Muse Glimmer 30B — mid-tier open-weight): input $0.35 / output $1.50 per 1M tokens — https://www.together.ai/pricing and https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- `Qwen/Qwen3.5-9B` (Qwen3.5 9B — smallest open-weight): input $0.17 / output $0.25 per 1M tokens — https://www.together.ai/pricing and https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- Prompt caching (automatic KV prefix reuse, no write surcharge): `moonshotai/Kimi-K3.1-Pro` read $0.20 per 1M tokens; `meta-models/Muse-Glimmer-30B` read $0.04 per 1M tokens; not offered (`-`) on `Qwen/Qwen3.5-9B` — https://docs.together.ai/docs/prompt-caching and https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- Batch API: 0% discount on text chat models (Together supports asynchronous 24h JSONL batch jobs with a separate rate-limit pool, but its official discounted-models list grants 50% off only to `openai/whisper-large-v3` and `nvidia/parakeet-tdt-0.6b-v3`; all other models run at standard serverless rates) — https://docs.together.ai/docs/batch-inference — checked 2026-12-16

## Meterline committed capacity
- Flat 20% off list price on remaining spend.

## Notes / judgement calls
- **DeepSeek model count:** As of 2026-12-16, DeepSeek's official first-party API (`https://api-docs.deepseek.com/quick_start/pricing/`) serves only two active text endpoints (`deepseek-v4-pro` and `deepseek-flash`; retired aliases `deepseek-v4-flash` and `deepseek-v4-flash-vision-exp` route to `deepseek-flash`). Rather than inventing an unofficial third DeepSeek model, we include both official models.
- **DeepSeek Peak vs. Off-Peak:** We use Peak rates as the baseline list price (worst-case synchronous traffic) and treat DeepSeek's automatic 50% Off-Peak rate (available 17h/day on weekdays and all weekend UTC) as the deferrable/batch pricing lever for traffic that can wait up to 24 hours.
- **Additional intermediate models verified (not needed for the 3-slot lineup):** OpenAI `gpt-6.1-terra` ($1.00 in / $0.05 cached / $5.00 out), Anthropic `claude-opus-5-5` ($4.00 in / $5.00 5m write / $0.20 read / $20.00 out), Google `gemini-4-neon` ($3.00 in / $0.15 cached / $15.00 out) and `gemini-3.8-flash` ($0.75 in / $0.075 cached / $3.75 out promotional through 2026-12-31), and Together `meta-models/Muse-Spark-Open-816B-A42B` ($1.25 in / $0.15 cached / $4.25 out).
- **Long-context price tiers:** Every selected model uses flat single-tier pricing across its context window except `claude-haiku-5-5`, which steps up 5x (`$0.50` in / `$2.50` out, `$0.625` 5m write / `$0.05` read) when a single request prompt exceeds 100,000 tokens. Our engine applies the `<= 100k` rate when `avgInputTokens <= 100_000` and the `> 100k` rate otherwise.
- **Cache write premium amortisation:** Only Anthropic currently charges a cache-write premium (`1.25x` base input for 5-minute TTL; Google's announced 1.25x Gemini 4 write fee starts 2027-01-12, so it is $0 during submission week). For Anthropic, we assume 5-minute TTL amortised over 10 requests per cached prefix window (1 write + 9 reads, effective cached-token price = `0.1 * cacheWrite + 0.9 * cacheRead`), and require sufficient request volume (`>= 1,000` requests/month) before crediting cache hits.
- **Batch + caching stacking:** OpenAI, Anthropic, Google Gemini, and DeepSeek Off-Peak all apply their 50% discount across cached-input rates as well as uncached input and output tokens (best-effort cache hits on async workers). Together AI text models have `batchDiscount = null` (0%) so no batch discount is credited there.
