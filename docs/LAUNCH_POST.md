# Meterline — Launch Post & X Thread

> Ready-to-publish launch copy announcing Meterline. Every technical detail and price rule below traces directly to the live codebase (`PRICING_SOURCES.md`, `MODEL_TIERS.md`, `ARCHITECTURE.md`, and `PROMPTS.md`).

---

## Short Launch Blog Post (~380 words)

### We built a free LLM API cost calculator that refuses to double-count savings

Most AI cost calculators ask you for one monthly bill, multiply it by a made-up "save up to 80%!" banner, and hide the result behind a sales form. Engineering leads close those tabs in five seconds.

So we built **Meterline** — a free, no-login LLM Cost Optimizer designed to be verifiable down to the penny.

#### How it actually works

1. **Start however you have your data:** Describe your pipelines in plain English (*"50k support chats/month on Claude Sonnet with a long system prompt, plus 200k nightly classifications"*), upload an OpenAI or Anthropic Console usage CSV (parsed 100% locally in your browser), or fill in the manual form directly. Every estimated field is badged **`inferred`** and must be reviewed before calculating.
2. **Zero LLM math, zero double-counting:** The LLM only parses text into a Zod-validated schema. All cost math runs in a pure, deterministic TypeScript engine in a strict sequential order:
   **model switch → easy-request routing → prompt caching → batch / off-peak pricing.**
   Each lever operates on the remaining running cost, so prompt caching is never credited on a model we already replaced, and routing never stacks on top of a full downgrade. Meterline's flat 20% committed-capacity discount is always reported separately.
3. **Every price links to official docs:** We catalogued 17 active models across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and open-weight models hosted on Together AI), including real provider quirks — like Anthropic's 5-minute cache-write amortisation, Claude Haiku's >100k context step-up, DeepSeek's 50% Off-Peak window, and Together AI's lack of a text batch discount.
4. **Honesty over hype:** If your setup already has under $50/month in self-serve savings left on the table, Meterline tells you straight up that you're already running lean instead of inventing fake switches. Want to stay ahead of model price cuts or share the tool with readers? Opt into price-drop email alerts, or drop our one-line `<script>` embed into your own engineering blog.

Try it free with no login — and share your `/r/[id]` link (with a dynamic savings preview card) straight in Slack when it's time to justify a model switch to your team.

---

## X (Twitter) Launch Thread (6 posts)

**1/6**
Most "LLM savings calculators" invent fake 80% numbers, double-count caching + batching, and gate results behind a demo call.

We built **Meterline** — a free, no-login LLM API cost optimizer with sourced official prices, strict sequential math, and shareable `/r/[id]` reports. 🧵

**2/6**
Start in 30 seconds:
- Describe your stack in plain English (every AI-estimated field gets an `inferred` badge to review first), OR
- Drop in an OpenAI / Anthropic Console usage CSV (parsed 100% in your browser — never uploaded), OR
- Edit the multi-line form directly.

**3/6**
Zero math is delegated to an LLM. Our deterministic cost engine applies 4 levers in strict order:
1. Model switch (scored on your exact input/output token mix)
2. Easy-request routing (only if no switch happened)
3. Prompt caching (priced on the *final* model)
4. Batch / Off-Peak (respecting per-provider stacking rules)

Every unit test proves `Σ lever savings === baseline − final` to the cent.

**4/6**
Real provider quirks are baked in from official pricing pages across 6 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Together AI):
- Anthropic cache-write amortisation & Haiku >100k step-up
- DeepSeek 50% Off-Peak window
- Together AI's 0% text batch discount

Every option links directly to its official pricing page.

**5/6**
And if your setup is already well-optimized (< $50/mo left on the table), Meterline tells you honestly — no fake savings.

You can also opt into model price-drop email alerts or embed the calculator in your own blog with one `<script>` tag.

**6/6**
Try it free (no login, instant shareable report + OG card):
👉 https://meterline-sand.vercel.app

Open-source & built in public with full pricing sources, model tier notes, and prompt failure logs in the repo:
`https://github.com/raiyan-noob/Meterline`
