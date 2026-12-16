# Pricing Sources

> **Every price in `src/lib/pricing/catalog.ts` must appear here** with its official URL and the date you checked it. Only official provider pages — no aggregators. Prices are USD per 1M tokens.
> Fill on Day 1. Model names below are slots: pick each provider's *current* flagship / mid / smallest model in your submission week.

## OpenAI
- <flagship>: input $X / output $Y per 1M tokens — https://openai.com/api/pricing/ — checked YYYY-MM-DD
- <mid>: input $X / output $Y per 1M tokens — https://openai.com/api/pricing/ — checked YYYY-MM-DD
- <small>: input $X / output $Y per 1M tokens — https://openai.com/api/pricing/ — checked YYYY-MM-DD
- Prompt caching (cached input): $X per 1M tokens — https://platform.openai.com/docs/guides/prompt-caching — checked YYYY-MM-DD
- Batch API: X% off — https://platform.openai.com/docs/guides/batch — checked YYYY-MM-DD

## Anthropic
- <flagship>: input $X / output $Y per 1M tokens — https://www.anthropic.com/pricing#api — checked YYYY-MM-DD
- <mid>: input $X / output $Y per 1M tokens — https://www.anthropic.com/pricing#api — checked YYYY-MM-DD
- <small>: input $X / output $Y per 1M tokens — https://www.anthropic.com/pricing#api — checked YYYY-MM-DD
- Prompt caching: write $X / read $Y per 1M tokens — https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching — checked YYYY-MM-DD
- Message Batches: X% off — https://docs.anthropic.com/en/docs/build-with-claude/batch-processing — checked YYYY-MM-DD

## Google (Gemini)
- <flagship>: input $X / output $Y per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked YYYY-MM-DD
- <mid>: … — same URL
- <small>: … — same URL
- Context caching: read $X per 1M tokens + storage $Y per 1M tokens/hour — https://ai.google.dev/gemini-api/docs/caching — checked YYYY-MM-DD
- Batch mode: X% off — https://ai.google.dev/gemini-api/docs/batch-mode — checked YYYY-MM-DD

## Mistral
- <flagship / mid / small>: … — https://mistral.ai/pricing#api-pricing — checked YYYY-MM-DD
- Batch: X% off — https://docs.mistral.ai/capabilities/batch/ — checked YYYY-MM-DD
- Caching: (state if not offered → engine treats caching as unavailable)

## DeepSeek
- <models>: input (cache miss) $X / input (cache hit) $Y / output $Z — https://api-docs.deepseek.com/quick_start/pricing — checked YYYY-MM-DD
- Context caching behaviour (automatic) — https://api-docs.deepseek.com/guides/kv_cache — checked YYYY-MM-DD

## Open-weight on a hosted provider (Groq and/or Together)
- <Llama large / mid / small>: … — https://groq.com/pricing — checked YYYY-MM-DD
- or — https://www.together.ai/pricing — checked YYYY-MM-DD
- Batch / caching: (document what exists)

## Meterline committed capacity
- Flat 20% off list price — assumption given in the assignment brief.

## Notes / judgement calls
- Long-context price tiers (e.g. > 200k tokens): TODO how handled.
- Cache write premium amortisation assumption: TODO.
