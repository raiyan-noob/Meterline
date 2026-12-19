# Landing Copy

> Live copy rendered on `/` (`src/app/page.tsx`, `src/components/landing/SocialProof.tsx`, `src/components/landing/LandingFaq.tsx`). Refine further after customer conversations in Task 5.8.

## Hero headline (≤ 10 words)
**Want the best deal for your daily LLM API usage?** (10 words)

## Subheadline (≤ 25 words)
Describe your workload in plain English. Get a sourced, line-by-line breakdown of cheaper models, caching, batch, and routing savings in 30 seconds. (23 words)

## Primary CTA
**Find my savings →**

## Social proof (MOCKED — placeholder, not real customers)
> _Mocked for demonstration:_ "Cut our tagging pipeline bill by 71% in an afternoon." — Head of Eng, Series A fintech (mocked)
> _Mocked:_ "Every number links to the pricing page. That's why I trusted it." — Founding engineer (mocked)

## FAQ
1. **Is my data stored?** When you click *See my savings*, we store only your structured workload numbers (model, request volume, token averages, task type, and caching/batch shares) and the computed report so your id link stays shareable. Your plain-English description is sent only to the intake model to pre-fill the form and is not saved in our database. Email, company, and role are saved in a separate private `leads` table only if you submit the post-results form, and are never queried or shown on public report pages.
2. **How accurate is this?** Every per-token rate, prompt-caching rate, and batch discount comes directly from official provider pricing pages, and every recommended model links straight to its source page. Quality tiers per task type are mapped from public benchmarks. Real-world savings still depend on your exact prompts and edge cases — always spot-check outputs before switching production traffic.
3. **Why is this free?** Meterline helps higher-spend teams reduce LLM costs further with a flat 20% committed-capacity discount off list rates. Teams with over $1,000/month in savings are offered an optional 15-minute call; teams already running lean (under $50/month left on the table) are told honestly that their setup is already efficient.
4. **Do I need to know my token counts?** No. You can describe your usage in plain English (for example, *"50k support chats/month with a long system prompt"*) and we'll pre-fill documented defaults while badging every estimated field as `inferred` so you can review and edit before calculating. You can also skip AI intake and fill in the manual form directly.
5. **Which providers do you cover?** We cover 6 providers and 17 active models across flagship, mid, and small tiers: OpenAI, Anthropic, Google (Gemini), Mistral, DeepSeek, and open-weight models hosted on Together AI.
