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
- Add dynamic `opengraph-image.tsx` + `generateMetadata` + share buttons, wire `POST /api/leads` + Resend email delivery.

## Day 3 — 2026-12-18
**Hours worked:** 3

**Shipped today:**
- Built `POST /api/reports` (`src/app/api/reports/route.ts`) with Zod + catalog-model validation, hourly per-IP rate limiting, unbiased 10-char base62 crypto IDs, and authoritative server-side `calculate()` recomputation persisted in Supabase `reports` (ignoring any client-supplied totals).
- Built the public `/r/[id]` report page (`src/app/r/[id]/page.tsx` + `not-found.tsx`) backed by a React-`cache()`d `server-only` `getReportById()` helper that selects strictly from `public.reports` (never `leads`), rendering daisyUI `HeadlineStats`, honest `SavingsBandBanner` messaging (`high` `> $1k/mo` Meterline call CTA, `efficient` `< $50/mo` "already lean" + price-drop CTA, `normal`), lazy-loaded Recharts `LeverChartSection` with accessible text summary & 4-lever `<dl>`, `LineBreakdown` cards with apples-to-apples top-3 model comparison tables, and `ShareButtons` (Copy link, X, LinkedIn).
- Added dynamic `1200×630` PNG Open Graph cards (`src/app/r/[id]/opengraph-image.tsx`) and `generateMetadata` (`openGraph` + `twitter:card=summary_large_image`) with `noindex` on missing IDs.
- Built the post-results lead capture and email pipeline: shared `LeadInputSchema`, `POST /api/leads` (Zod validation, silent `website` honeypot drop, hourly IP rate limit, `report_id` FK verification, isolated `public.leads` insert), `sendReportLinkEmail()` via Resend (best-effort after insert so email errors never lose a saved lead), and the post-results `LeadCaptureForm` (`#lead-capture`) on `/r/[id]`.
- Wired the complete end-to-end flow in `WorkloadForm` (**"See my savings"** → `POST /api/reports` → `router.push("/r/[id]")`) and expanded the automated test suite to **23 test files / 93 passing tests** (updating `TESTS.md`).

**Learned:**
- With Next.js 16 `cacheComponents: true`, keeping the dynamic `/r/[id]/page.tsx` synchronous and awaiting `params` inside a `<Suspense>` child preserves the prerenderable nav shell while letting `notFound()` render cleanly on missing report IDs.
- In Next.js 16, passing `images` (even `undefined` or `[]`) inside `generateMetadata` overrides a colocated `opengraph-image.tsx`; omitting `images` lets Next.js wire the dynamic PNG automatically for both Open Graph and `twitter:card=summary_large_image`.
- `next/dynamic` with `ssr: false` must sit inside a thin `"use client"` wrapper (`LeverChartLazy`) rather than a Server Component to both avoid Recharts SSR measurement warnings and properly code-split Recharts for Lighthouse.
- Wrapping `getReportById()` in React `cache()` deduplicates the Supabase read across `generateMetadata` and `ReportContent` within the same request.

**Stuck on:**
- Three `/api/leads` route tests initially returned `400` on minimal `{ email }` payloads because Zod 4's `z.union([..., z.undefined()])` does not mark omitted object keys as optional; chaining `.optional().nullable()` fixed `LeadInputSchema` cleanly.
- Verified `next/dynamic` + `ssr: false` placement against Next.js 16's lazy-loading docs before writing the Recharts wrapper so `next build` won't reject `ssr: false` inside a Server Component.

**Tomorrow:**
- Polish the landing page (copy + FAQ + labelled mocked social proof), audit loading/error/404/375 px mobile states, run mobile Lighthouse and security checks, and continue customer outreach/interviews (`CUSTOMER_CONVERSATIONS.md`).

## Day 4 — 2026-12-19
**Hours worked:** 4

**Shipped today:**
- Built the complete landing page (`src/app/page.tsx`, `SocialProof.tsx`, `LandingFaq.tsx`) with sticky frosted navigation, primary **Find my savings →** CTA, explicitly badged mocked social proof, 5 factual native `<details>` FAQ items synced with `LANDING_COPY.md`, and an ambient pure-CSS dot-grid/drifting-orb backdrop (`AmbientBackdrop.tsx`, `globals.css`) with hover polish.
- Added full loading, error, empty, and 404 states across the flow: root `not-found.tsx` and `error.tsx` (using Next.js 16 `retry()`), `/r/[id]/loading.tsx` and `/r/[id]/error.tsx`, wrapped `/r/[id]/not-found.tsx` in the page shell, handled zero-spend empty states (`currentMonthly < $0.01`), and hardened 375 px mobile responsiveness (`min-w-0`, full-width sliders, `break-words`).
- Completed the security hardening pass: audited zero hardcoded secrets in `src/` and `import "server-only"` on all 7 server modules, added streaming byte-size limits (`readBoundedJson`: `8 KB` `/api/intake`, `32 KB` `/api/reports`, `4 KB` `/api/leads` returning `413`), and configured baseline HTTP security headers in `next.config.ts`.
- Fixed two real UX issues caught in live testing: reset the **"Generating report..."** button cleanly on Back navigation using React `useTransition()` + `pageshow` listener (`WorkloadForm.tsx`), added secret-free `[intake]` server diagnostic logs, and added `data-scroll-behavior="smooth"` on `<html>` to clear a Next.js 16 dev warning.
- Built 4 bonus features (keeping `/api/intake` as the sole LLM endpoint): client-side OpenAI & Anthropic usage CSV import (`csvImport.ts`, `CsvUsageImport.tsx` with 1-click sample CSV), embeddable `<script>` widget (`/embed`, `public/embed.js`, `EmbedSnippetCard.tsx`, iframe framing headers), pure price-change alert diff engine + Resend notifier (`priceAlerts.ts`, `POST /api/alerts/price-change` with Bearer secret & `dryRun`), and launch blog post + X thread (`docs/LAUNCH_POST.md`), expanding the test suite to **27 test files / 106 passing tests**.
- Verified production `npm run build` (`/` & `/embed` static, `/r/[id]` Partial Prerendered), deployed live to Vercel (`https://meterline-sand.vercel.app`), verified live `POST /api/reports`, `Twitterbot` OG metadata, and `1200×630` PNG OG image (`68.9 KB`), and ran Mobile Lighthouse against the live URL — shipping targeted fixes for compositing (`blur-3xl` / per-card `backdrop-filter`), dark-mode `badge-soft badge-primary` contrast (`3.15:1`), Recharts `aria-hidden-focus`, and `ShareButtons` WCAG 2.5.3 `aria-label` mismatch.

**Learned:**
- Next.js 16 preserves mounted Client Component state across Back navigation / router cache, so leaving a submit flag `true` after `router.push()` permanently freezes the button until refresh; pairing `finally { setSubmitting(false) }` with `useTransition()` fixes it cleanly.
- Running real Mobile Lighthouse on the deployed URL caught three subtle issues we would have missed visually: `blur-3xl` + per-card `backdrop-filter` inflated mobile TBT on `/`, daisyUI's `badge-soft badge-primary` drops to `3.15:1` contrast in dark mode, and Recharts v3 renders focusable SVG nodes inside `aria-hidden="true"`.
- Scoping `X-Frame-Options: DENY` to `/((?!embed).*)` while setting `Content-Security-Policy: frame-ancestors *` on `/embed` keeps the main app clickjack-protected while letting bloggers embed the widget cleanly.

**Stuck on:**
- Hit a transient `"AI intake is temporarily unavailable"` error during manual browser testing; live diagnostics against Supabase and Gemini confirmed the exact prompt succeeded (`HTTP 200`, 3.0 s), pointing to a brief upstream Gemini 503 spike and prompting us to add secret-free `[intake]` status logging.
- Initial Mobile Lighthouse on `/` scored Perf `71` (while `/r/[id]` scored Perf `93`, BP `100`) due to a 1.8 s mobile compositing block from animated `blur-3xl` layers; removing `blur-3xl` on already-soft radial gradients and restricting `backdrop-blur` to the sticky nav bar targets Perf ≥ 85 on re-measurement.

**Tomorrow:**
- Re-run Mobile Lighthouse on `https://meterline-sand.vercel.app/` and `/r/[id]` after Vercel finishes deploying commit `1bef300`, confirm `Perf ≥ 85 / A11y ≥ 90 / BP ≥ 90`, and save the scores + 3+ product screenshots in `docs/screenshots/` plus a 2–3 min demo video.
- Finalize `README.md`, `ARCHITECTURE.md`, `TESTS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`, and write up all 3 real customer interviews in `CUSTOMER_CONVERSATIONS.md`.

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
