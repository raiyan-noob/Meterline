# TokenTrim — find the cheaper LLM that does the same job

> TODO (Day 5): 2–3 sentences on what you built and who it's for.
> Draft: TokenTrim tells engineering leads at seed-to-Series-B startups exactly how much they're overspending on LLM APIs. Describe your workload in plain English and get a sourced, line-by-line breakdown of cheaper models, caching, batch and routing savings. No login.

**Live:** https://TODO.vercel.app · **Demo video:** TODO (Loom link)

## Screenshots

<!-- TODO Day 5: add at least 3 -->
| Landing + intake | Results | Share card (OG image) |
|---|---|---|
| ![intake](docs/screenshots/intake.png) | ![results](docs/screenshots/results.png) | ![og](docs/screenshots/og.png) |

## Quick start

```bash
git clone https://github.com/<you>/<repo>.git
cd <repo>
npm install
cp .env.example .env.local   # fill in values (see below)
npm run dev                  # http://localhost:3000
```

Other scripts: `npm run lint` · `npm run typecheck` · `npm test` · `npm run build`

### Database

Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor (or `supabase db push`).

### Environment variables

| Name | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | Absolute URL for share links and OG images |
| `SUPABASE_URL` | server | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Server-side DB access (never exposed to client) |
| `RESEND_API_KEY` | server only | Transactional email |
| `EMAIL_FROM` | server | Verified sender, e.g. `TokenTrim <reports@yourdomain.com>` |
| `INTAKE_LLM_API_KEY` | server only | Key for the plain-English intake model |
| `INTAKE_LLM_MODEL` | server | Model id used for intake |
| `AI_INTAKE_ENABLED` | server | `false` disables the LLM; manual form still works |
| `LLM_DAILY_CAP_USD` | server | Hard daily spend cap (default `4.50`, below the $5 limit) |

### Deploy

Import the repo in Vercel, add the env vars above, deploy. CI runs on every push to `main`.

## Decisions

<!-- TODO: 5 real trade-offs, each "chose X over Y because Z; the cost of this choice is W". Candidates: -->
1. TODO — e.g. Rate limiting in Postgres (Supabase RPC) instead of Redis/Upstash: one less service, slightly slower, fine at this volume.
2. TODO — e.g. Engine runs on the client (instant preview) and on the server (source of truth for saved reports).
3. TODO — e.g. Downgrade applied before caching/batch, so caching is never credited on a model we replace.
4. TODO — e.g. Prices hard-coded in a typed, versioned catalog instead of scraped live.
5. TODO — e.g. Email asked only after results; no auth at all.

## Docs

[ARCHITECTURE](ARCHITECTURE.md) · [BUILD_LOG](BUILD_LOG.md) · [RETRO](RETRO.md) · [TESTS](TESTS.md) · [PRICING_SOURCES](PRICING_SOURCES.md) · [MODEL_TIERS](MODEL_TIERS.md) · [PROMPTS](PROMPTS.md) · [GTM](GTM.md) · [UNIT_ECONOMICS](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY](LANDING_COPY.md) · [METRICS](METRICS.md) · [PLAN](PLAN.md)
