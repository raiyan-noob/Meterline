# 5-Day Build Plan — LLM Cost Optimizer (Meterline Round 1)

> Working name: **TokenTrim** (rename freely — naming is part of the test. Shortlist: TokenTrim, BillCut, Leaner, Downshift, PromptLedger).
> Stack: Next.js (App Router) + TypeScript + Tailwind v4 + daisyUI · Supabase (Postgres) · Resend · Vercel.

## Assumptions (copy these into BUILD_LOG.md Day 1)

- Brief window starts **2026-12-16 (Day 1 = today)** → deadline **2026-12-22, 11:59 PM IST** (release + 6 days).
- **Days 1–5 = Dec 16–20** are build days. **Day 6 = Dec 21** is buffer + RETRO + submission. Dec 22 is emergency slack only — aim to submit on Day 6.
- That gives commits on 6 calendar days (rule: ≥ 5). Commit at least **3–6 times per day**, Conventional Commits, small and meaningful.
- Intake LLM: one cheap, fast model with native JSON-schema output (e.g. Gemini Flash-class or GPT mini-class). Called with `fetch` from a route handler — no SDK lock-in.
- Rate limiting + daily spend cap live in **Supabase** (one SQL function), so there is no extra service.

## Rubric-driven priorities

| Weight | Dimension | What it means for the plan |
|---|---|---|
| 25 | Entrepreneurial | Customer calls start **Day 1**, not Day 5. GTM/UNIT_ECONOMICS written while building. |
| 15 | Engineering | CI green from Day 1. Tests written alongside the engine. Deploy on Day 1. |
| 15 | Thinking | Capture decisions/bugs daily in BUILD_LOG "Learned / Stuck on" — feeds README "Decisions" + RETRO. |
| 15 | Programming | Pure engine in `src/lib/engine`, typed, zero React/IO imports. |
| 10 | AI judgment | LLM only for intake. Zod validation, timeout, fallback, cap. |
| 10 | Cost engine | Lever order documented and unit-tested (no double counting). |
| 10 | Discipline | Daily BUILD_LOG entry + commits every day. |

---

## Day 1 — Wed Dec 16 (today) · Setup + pricing + deploy (~8 h)

**Goal: repo live with green CI, a deployed skeleton, and a sourced price catalog.**

**Morning — setup (~1.5 h)**

- [x] Scaffold Next.js + TS + Tailwind + daisyUI, Vitest, CI workflow, folder structure, `.env.example`, Supabase migration.
- [x] All required root Markdown files created as templates.
- [ ] Create **public GitHub repo**, push. Confirm the CI check goes green.
- [ ] Create accounts/projects: Supabase, Resend (verify domain or use `onboarding@resend.dev` for testing), Vercel (import repo), LLM provider key **with a provider-side monthly budget limit**.
- [ ] **Send 10–15 outreach messages** for customer conversations (friends at startups, ex-colleagues, local dev Discord/Slack, LinkedIn, X). Ask for 15 minutes. You need 3 real calls; ask many to get 3.

**Rest of the day — data + deploy**

1. **Pricing research (2.5 h)** — for each of 6 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq/Together open-weight) pick flagship / mid / small. Record input, output, cached-input (read), cache-write (if any), batch discount, from the **official pricing pages only**. Fill `PRICING_SOURCES.md` with URL + `checked 2026-12-16` for every number.
2. Encode it in `src/lib/pricing/catalog.ts` (typed `ModelPrice[]`, with `sourceUrl` + `checkedAt` per entry, `PRICING_VERSION` constant).
3. **Model tiers (1.5 h)** — fill `MODEL_TIERS.md`: per task type, tier each model (`frontier` / `good` / `budget`) with a benchmark link (LMArena, Artificial Analysis, SWE-bench, BFCL, etc.). Encode in `src/lib/pricing/tiers.ts`.
4. Run the Supabase migration (`supabase/migrations/0001_init.sql`) in the SQL editor. Add env vars to Vercel. **Deploy** the placeholder landing page.
5. Landing page shell with daisyUI theme + hero from `LANDING_COPY.md` draft.
6. Tests: catalog sanity (every model has source URL, prices > 0, 6 providers × 3 tiers present).

Customer: book calls for Days 2–4. Draft `LANDING_COPY.md`.

End of day: write BUILD_LOG Day 1 entry (2026-12-16).

Commits: `chore: scaffold next.js app with tailwind and daisyui`, `ci: add lint, typecheck and test workflow`, `docs: add required submission files as templates`, `feat: add sourced price catalog for 6 providers`, `feat: add per-task quality tiers`, `test: validate price catalog completeness`, `feat: landing page shell`.

## Day 2 — Thu Dec 17 · Cost engine (~8 h) — the core

**Goal: deterministic engine, fully unit tested.** No UI work today beyond wiring.

Lever order (apply each to the running cost; savings = delta at each step, so the deltas sum exactly to `baseline − final`):

1. **Baseline** — `requests × (in × p_in + out × p_out)`.
2. **Downgrade** — cheapest model whose tier for this task type satisfies the quality requirement (`frontier` → frontier only; `good enough` → good+; `cheapest` → budget+). Applied first because it changes the price sheet every later lever uses.
3. **Routing** — only if the line was *not* downgraded (e.g. "must stay frontier"): route an assumed easy share to the provider's small model. Assumed split per task type (documented): classification 50%, chat 30%, summarisation 30%, RAG 25%, code 15%, agentic 10%.
4. **Caching** — repeated-prefix share of input priced at the *final* model's cached-read rate (+ write cost amortised). Only if the final model supports caching.
5. **Batch** — deferrable share at the final model's batch discount (only if provider offers batch; note whether caching and batch stack per provider docs).
6. **Committed capacity (Meterline)** — flat 20% off list on what remains; shown separately as "with Meterline".

Files: `src/lib/engine/types.ts`, `levers/*.ts`, `calculate.ts`, `recommend.ts` (top-3 options per line + one-sentence reason), `summary.ts` (totals, savings band: `<$50` honest / `>$1,000` Meterline CTA).

Tests (≥ 6 engine tests): baseline math; downgrade respects quality; no caching savings on a replaced model; levers sum to total (no double count); batch only on deferrable share; already-efficient workload returns ~0 savings; frontier requirement never downgraded.

Commits: `feat(engine): baseline cost per workload line`, `feat(engine): downgrade lever`, `test(engine): prove levers are not double counted`, …

## Day 3 — Fri Dec 18 · Input form + AI intake (~8 h)

**Goal: user can describe workload (manual or plain English) and see numbers.**

1. Workload form (multi-line, add/remove line, provider→model select, all 8 fields). daisyUI `fieldset`, `select`, `range`. Persist to `localStorage` (debounced) — survives reload.
2. Zod `WorkloadSchema` shared by form, API and engine.
3. `POST /api/intake`: max input 2,000 chars → rate limit (5/IP/hour) → daily spend cap check → LLM call with JSON-schema output, 8 s timeout → Zod validate → return lines with `inferred: string[]` field list. Any failure → `{ ok:false, reason }` → UI shows manual form with a clear message.
4. Review step: extracted lines shown editable, inferred values badged "inferred". Calculate only after user confirms.
5. `AI_INTAKE_ENABLED=false` kill switch — page still fully works.
6. Tests (≥ 2): valid LLM JSON parses; invalid/missing fields rejected; out-of-range values (negative tokens) rejected; markdown-fenced JSON handled.
7. Write `PROMPTS.md` v1 and log what broke.

Customer: 1–2 calls today. Write notes **same day** in `CUSTOMER_CONVERSATIONS.md`.

## Day 4 — Sat Dec 19 · Results, persistence, sharing, email (~8 h)

1. `POST /api/reports` — recompute server-side (never trust client numbers), store in `reports`, return short id.
2. `/r/[id]` results page: big headline numbers, per-line breakdown with reason, top-3 comparison table, lever contribution chart (Recharts bar / stacked), savings-band messaging.
3. `opengraph-image.tsx` for `/r/[id]` (dynamic savings figure) + Twitter card metadata. "Share" buttons (copy link, X, LinkedIn).
4. Lead form (email + optional company, role, spend band) → `POST /api/leads` (rate limited, honeypot field) → Supabase → Resend email with report link. High savings → "Book a call" CTA; low savings → "tell me when prices drop" opt-in.
5. Public page never selects email/company (they live in `leads`, not `reports`).

## Day 5 — Sun Dec 20 · Polish, quality bars, docs (~8 h)

1. Lighthouse mobile on the deployed URL: Perf ≥ 85, A11y ≥ 90, BP ≥ 90. Fix contrast, labels, alt text, `lang`, font loading, lazy-load the chart.
2. Error/empty/loading states; 404 for unknown report; mobile layout.
3. Finish docs: README (screenshots ×3, demo video via Loom, Decisions ×5), ARCHITECTURE, TESTS, GTM, UNIT_ECONOMICS, METRICS, LANDING_COPY, PROMPTS.
4. Third customer call by today at the latest.
5. If time remains → one bonus only (recommended: **launch post / X thread** — cheap, entrepreneurial points).

## Day 6 — Mon Dec 21 · Buffer, RETRO, submit

- RETRO.md (5 answers, 150–400 words each), final BUILD_LOG entry.
- Re-verify: CI green on latest commit, deployed URL loads in incognito, OG image renders (opengraph.xyz), all filenames exact, `git log --pretty=format:"%ad" --date=short | sort -u` shows ≥ 5 days.
- Submit the Google Form **well before 11:59 PM IST**.

---

## Daily routine (non-negotiable)

- Start: read yesterday's "Tomorrow" line.
- During: commit every meaningful step; note decisions/bugs as they happen (raw material for BUILD_LOG + RETRO).
- End: write the BUILD_LOG entry honestly, push, check CI.

## Submission checklist

- [ ] Public GitHub repo · [ ] Live Vercel URL
- [ ] README · ARCHITECTURE · BUILD_LOG · RETRO · TESTS · PRICING_SOURCES · MODEL_TIERS · PROMPTS
- [ ] GTM · UNIT_ECONOMICS · CUSTOMER_CONVERSATIONS (3 real) · LANDING_COPY · METRICS
- [ ] `.github/workflows/ci.yml` green · ≥ 8 tests (≥ 5 engine incl. double-count, ≥ 2 LLM validation)
- [ ] All 6 MVP features work end to end · Lighthouse thresholds met · No secrets in repo/bundle · $5/day cap enforced
