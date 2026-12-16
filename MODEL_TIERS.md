# Model Quality Tiers

> Tiers per task type: **`frontier`** (top available intelligence; satisfies *"Must stay frontier"*), **`good`** (strong production quality; satisfies *"Good enough is fine"*), **`budget`** (cost-first baseline; satisfies *"Cheapest that works"*).
> Every one of the **17 models** in `src/lib/pricing/catalog.ts` is placed in all **6 task types** below (`102` placements), each backed by a public benchmark, leaderboard, or official provider model card checked on **2026-12-16**.

## Quality requirement → allowed tiers

| User requirement | Enum value | Allowed tiers |
|---|---|---|
| Must stay frontier | `frontier` | `frontier` |
| Good enough is fine | `good_enough` | `frontier`, `good` |
| Cheapest that works | `cheapest` | `frontier`, `good`, `budget` |

## Evidence sources by task type

| Task type | Primary public benchmark / leaderboard | Secondary / official documentation |
|---|---|---|
| Chat (`chat`) | LMArena Text Leaderboard — https://lmarena.ai/leaderboard | Artificial Analysis Intelligence Index — https://artificialanalysis.ai/ |
| Classification / extraction (`classification`) | Official structured-output & JSON-schema model cards + BFCL v4 — https://gorilla.cs.berkeley.edu/leaderboard.html | Artificial Analysis — https://artificialanalysis.ai/ |
| Summarisation (`summarisation`) | LMArena / Artificial Analysis + long-context faithfulness benchmarks (AA-LCR, Hallu Bench) | Official provider model cards & context-window docs |
| Code generation (`code`) | SWE-bench — https://www.swebench.com/ · Terminal-Bench 4.x / FrontierSWE / DeepSWE | LMArena WebDev — https://lmarena.ai/leaderboard |
| RAG / Q&A (`rag`) | OfficeQA Pro v2 / AA-LCR / LongBench v2 — https://artificialanalysis.ai/ | Official context-window & Document QnA model cards |
| Agentic / multi-step (`agentic`) | OSWorld 2.1 · Terminal-Bench 4.x · BFCL / TAU2-Bench — https://gorilla.cs.berkeley.edu/leaderboard.html | Official provider agentic evaluation cards |

---

## Tiers

### 1. Chat (`chat`)

| Model ID | Tier | Evidence & Source (checked 2026-12-16) |
|---|---|---|
| `gpt-6.3-astra` | `frontier` | OpenAI flagship (~64–65 Artificial Analysis Intelligence Index; top-tier LMArena conversational ranking) — https://artificialanalysis.ai/ · https://openai.com/business/pricing/#api |
| `gpt-6.2-sol` | `good` | OpenAI everyday workhorse model positioned directly below Astra for general multi-turn work — https://openai.com/business/pricing/#api · https://artificialanalysis.ai/ |
| `gpt-6-luna` | `budget` | OpenAI smallest high-volume tier optimized for focused tasks over open-ended nuance — https://openai.com/business/pricing/#api |
| `claude-fable-5-2` | `frontier` | Anthropic flagship for demanding reasoning and rich multi-turn dialogue (adaptive thinking, default `high` effort) — https://platform.claude.com/docs/en/models/overview · https://lmarena.ai/leaderboard |
| `claude-sonnet-5-5` | `good` | Anthropic mid-tier workhorse (*"best combination of speed and intelligence"*) — https://platform.claude.com/docs/en/models/overview · https://lmarena.ai/leaderboard |
| `claude-haiku-5-5` | `budget` | Anthropic fastest cost-efficiency tier prioritized for latency/throughput over deep open-ended chat — https://platform.claude.com/docs/en/models/overview |
| `gemini-4-carbon` | `frontier` | Google's strongest reasoning & general knowledge flagship (top-tier LMArena >1520 Elo) — https://ai.google.dev/gemini-api/docs/models · https://lmarena.ai/leaderboard |
| `gemini-4-hydrogen` | `good` | Google Gemini 4 everyday speed-and-intelligence tier for interactive chat — https://ai.google.dev/gemini-api/docs/models · https://lmarena.ai/leaderboard |
| `gemini-3.5-flash-lite` | `budget` | Google high-throughput 3.5 Flash-Lite built for simple data processing and translation — https://ai.google.dev/gemini-api/docs/models |
| `mistral-large-latest` | `good` | Mistral Large 4 (1T/52B MoE, Artificial Analysis Index ~26, Mistral Performance rating 3/4, fluent in 160+ languages) — https://docs.mistral.ai/models/mistral-large-4-0 · https://artificialanalysis.ai/ |
| `mistral-small-latest` | `good` | Mistral Small 4 (119B/6.5B hybrid instruct/reasoning MoE, Mistral Performance rating 3.5/4) — https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| `ministral-3b-latest` | `budget` | Ministral 3 3B dense edge model (Mistral Performance rating 1/4) — https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| `deepseek-v4-pro` | `frontier` | DeepSeek V4 Pro 0813 flagship reasoning/chat model (1M context, dual thinking/non-thinking modes) — https://api-docs.deepseek.com/quick_start/pricing/ · https://lmarena.ai/leaderboard |
| `deepseek-flash` | `good` | DeepSeek V4.1 Flash 1214 fast general-purpose model with thinking & non-thinking modes — https://api-docs.deepseek.com/updates |
| `moonshotai/Kimi-K3.1-Pro` | `frontier` | 3T-class open-weight flagship (52% Humanity's Last Exam, 8.3% Hallu Bench Hard claim error rate) — https://www.together.ai/models/kimi-k3-1-pro |
| `meta-models/Muse-Glimmer-30B` | `good` | Meta 30B dense multimodal model with full-parameter activation on every token — https://www.together.ai/models/muse-glimmer |
| `Qwen/Qwen3.5-9B` | `budget` | Compact 9B model (81.2% MMMLU across 201 languages; sub-10B parameter ceiling on open-ended chat) — https://www.together.ai/models/qwen3-5-9b |

### 2. Classification / extraction (`classification`)

| Model ID | Tier | Evidence & Source (checked 2026-12-16) |
|---|---|---|
| `gpt-6.3-astra` | `frontier` | Flagship reasoning + strict structured JSON schema support (over-provisioned for most tagging, ceiling accuracy) — https://openai.com/business/pricing/#api |
| `gpt-6.2-sol` | `frontier` | Mid-tier OpenAI workhorse reaches ceiling accuracy on schema-constrained classification and entity extraction — https://openai.com/business/pricing/#api · https://artificialanalysis.ai/ |
| `gpt-6-luna` | `good` | OpenAI explicitly positions Luna for *"focused, high-volume tasks"* such as ticket tagging and structured extraction — https://openai.com/business/pricing/#api |
| `claude-fable-5-2` | `frontier` | Top-tier reasoning for ambiguous multi-label taxonomy or legal/medical extraction — https://platform.claude.com/docs/en/models/overview |
| `claude-sonnet-5-5` | `frontier` | Ceiling reliability on structured tool/JSON extraction at 1/4th Fable's cost — https://platform.claude.com/docs/en/models/overview |
| `claude-haiku-5-5` | `good` | Anthropic docs explicitly designate Haiku 5.5 *"For high-volume, latency-sensitive tasks such as classification, extraction, and routing"* — https://platform.claude.com/docs/en/models/overview |
| `gemini-4-carbon` | `frontier` | Highest multimodal/document extraction accuracy in the Gemini 4 lineup — https://ai.google.dev/gemini-api/docs/models |
| `gemini-4-hydrogen` | `frontier` | Gemini 4 native structured JSON schema output with frontier-grade taxonomy adherence — https://ai.google.dev/gemini-api/docs/models |
| `gemini-3.5-flash-lite` | `good` | Google docs: *"optimized for high-volume agentic tasks, translation, and simple data processing"* with native `responseSchema` — https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite |
| `mistral-large-latest` | `frontier` | 1T MoE with native Structured Outputs & Function Calling; strong on finance/legal vertical extraction — https://docs.mistral.ai/models/mistral-large-4-0 |
| `mistral-small-latest` | `good` | Native Structured Outputs & Function Calling (Performance 3.5/4, Speed 4/4) — https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| `ministral-3b-latest` | `budget` | 3B dense edge model with Structured Outputs; best limited to simple few-class labels (Performance 1/4) — https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| `deepseek-v4-pro` | `frontier` | Flagship reasoning + native JSON Output and Tool Calls — https://api-docs.deepseek.com/quick_start/pricing/ |
| `deepseek-flash` | `good` | Native JSON Output & Tool Calls with 2,500 concurrency limit for bulk classification — https://api-docs.deepseek.com/quick_start/pricing/ |
| `moonshotai/Kimi-K3.1-Pro` | `frontier` | 3T open-weight flagship with Structured Outputs & Function Calling (64.4 OfficeQA Pro v2 extraction) — https://www.together.ai/models/kimi-k3-1-pro · https://docs.together.ai/docs/serverless-models |
| `meta-models/Muse-Glimmer-30B` | `good` | 30B dense model with Function Calling & Structured Outputs verified on Together Serverless — https://docs.together.ai/docs/serverless-models |
| `Qwen/Qwen3.5-9B` | `good` | 89.2% OCRBench, 66.1% BFCL-V4, and verified Structured Outputs on Together Serverless — https://www.together.ai/models/qwen3-5-9b · https://docs.together.ai/docs/serverless-models |

### 3. Summarisation (`summarisation`)

| Model ID | Tier | Evidence & Source (checked 2026-12-16) |
|---|---|---|
| `gpt-6.3-astra` | `frontier` | Flagship synthesis accuracy and nuance preservation across complex multi-document inputs — https://openai.com/business/pricing/#api · https://artificialanalysis.ai/ |
| `gpt-6.2-sol` | `good` | Strong everyday summarisation fidelity across standard business & technical documents — https://openai.com/business/pricing/#api |
| `gpt-6-luna` | `budget` | High-volume short-document summarisation (smaller instant context ceiling than mid/flagship tiers) — https://openai.com/business/pricing/#api |
| `claude-fable-5-2` | `frontier` | 1M-token context flagship with highest faithfulness on dense long-form synthesis — https://platform.claude.com/docs/en/models/overview |
| `claude-sonnet-5-5` | `good` | 1M-token context mid-tier model with strong instruction adherence on length/format constraints — https://platform.claude.com/docs/en/models/overview |
| `claude-haiku-5-5` | `good` | 1M-token context fast model well-suited to routine ticket, thread, and meeting summarisation — https://platform.claude.com/docs/en/models/overview |
| `gemini-4-carbon` | `frontier` | 1M-token unified multimodal context built for high factual accuracy across PDFs/docs — https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon |
| `gemini-4-hydrogen` | `good` | 1M-token context Gemini 4 workhorse for fast document and transcript digests — https://ai.google.dev/gemini-api/docs/models |
| `gemini-3.5-flash-lite` | `good` | Reliable high-volume text/multimodal summarisation in Google's current 3.5 Flash-Lite tier — https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite |
| `mistral-large-latest` | `good` | 1M-token context with native Document QnA (Artificial Analysis Index ~26) — https://docs.mistral.ai/models/mistral-large-4-0 |
| `mistral-small-latest` | `good` | 256K context window with native Document QnA (Mistral Performance 3.5/4) — https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| `ministral-3b-latest` | `budget` | 3B parameter edge model; acceptable for short, extractive summaries (Performance 1/4) — https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| `deepseek-v4-pro` | `frontier` | 1M-token context flagship with up to 384K output for exhaustive synthesis — https://api-docs.deepseek.com/quick_start/pricing/ |
| `deepseek-flash` | `good` | 1M-token context fast model capable of nightly batch digests at high concurrency — https://api-docs.deepseek.com/quick_start/pricing/ |
| `moonshotai/Kimi-K3.1-Pro` | `frontier` | 1M-token context, 8.3% claim-level hallucination rate on Kimi Hallu Bench Hard — https://www.together.ai/models/kimi-k3-1-pro |
| `meta-models/Muse-Glimmer-30B` | `good` | 30B dense model with 128K+ sliding/global attention context for multi-turn synthesis — https://www.together.ai/models/muse-glimmer |
| `Qwen/Qwen3.5-9B` | `budget` | 9B compact model (262K context, 63.0% AA-LCR / 55.2% LongBench v2; lower synthesis ceiling on dense prose) — https://www.together.ai/models/qwen3-5-9b |

### 4. Code generation (`code`)

| Model ID | Tier | Evidence & Source (checked 2026-12-16) |
|---|---|---|
| `gpt-6.3-astra` | `frontier` | 67.3% Terminal-Bench 4.1 and ~89.6% code migration evaluations — https://openai.com/business/pricing/#api · https://artificialanalysis.ai/ |
| `gpt-6.2-sol` | `good` | OpenAI's primary coding workhorse (*"from coding to powering agents at scale"*) — https://openai.com/business/pricing/#api |
| `gpt-6-luna` | `budget` | Lightweight model suited to localized syntax/boilerplate tasks rather than multi-file repo changes — https://openai.com/business/pricing/#api |
| `claude-fable-5-2` | `frontier` | 69.9% FrontierSWE v2 and 66.16% Terminal-Bench 4.1 (Mini-SWE-agent) / 65.8% (Claude Code) — https://platform.claude.com/docs/en/models/overview · https://www.swebench.com/ |
| `claude-sonnet-5-5` | `good` | 63.9% Terminal-Bench 4.1 (Claude Code harness) at 1/4th Fable's token cost — https://platform.claude.com/docs/en/models/overview |
| `claude-haiku-5-5` | `budget` | 40.0% Terminal-Bench 4.1; useful as a fast subagent for localized edits, below `good` for standalone repo tasks — https://platform.claude.com/docs/en/models/overview |
| `gemini-4-carbon` | `frontier` | Google's flagship built specifically for *"complex software engineering"* and deep reasoning — https://ai.google.dev/gemini-api/docs/models |
| `gemini-4-hydrogen` | `good` | Built for *"everyday coding and agentic workflows"* (~1701 LMArena WebDev) — https://ai.google.dev/gemini-api/docs/models · https://lmarena.ai/leaderboard |
| `gemini-3.5-flash-lite` | `budget` | ~54% SWE-bench Pro public baseline; cost-effective for simple scripts/helpers, below mid-tier coding models — https://ai.google.dev/gemini-api/docs/models |
| `mistral-large-latest` | `good` | 61.7% DeepSWE v1.1, 59.4% SWE-Atlas-QnA, 28.3% Terminal-Bench 4 (49.8% Coding Agent Index) — https://docs.mistral.ai/models/mistral-large-4-0 |
| `mistral-small-latest` | `good` | Unifies Mistral's Devstral coding + Magistral reasoning lines into one MoE (Performance 3.5/4) — https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| `ministral-3b-latest` | `budget` | 3B dense edge model; suited only to trivial completions (Performance 1/4) — https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| `deepseek-v4-pro` | `frontier` | ~80.6% SWE-bench Verified and 55.4% SWE-bench Pro with FIM & thinking modes — https://api-docs.deepseek.com/quick_start/pricing/ · https://www.swebench.com/ |
| `deepseek-flash` | `good` | 61.1% Terminal-Bench 4.1 (Claude Code harness) and 13.1 SWE-sweep in V4.1-Flash-1214 — https://api-docs.deepseek.com/updates |
| `moonshotai/Kimi-K3.1-Pro` | `frontier` | 65.7% Terminal-Bench 4.0, 61.2% Kimi Code Bench 3.0 Long-horizon, 61% SciCode, 47.1% FrontierCode — https://www.together.ai/models/kimi-k3-1-pro |
| `meta-models/Muse-Glimmer-30B` | `budget` | 30B dense model focused on tool-calling loops rather than standalone repository code synthesis — https://www.together.ai/models/muse-glimmer |
| `Qwen/Qwen3.5-9B` | `budget` | 65.6% LiveCodeBench v6 on single-function problems, but 9B size limits multi-file codebase reasoning — https://www.together.ai/models/qwen3-5-9b |

### 5. RAG / Q&A (`rag`)

| Model ID | Tier | Evidence & Source (checked 2026-12-16) |
|---|---|---|
| `gpt-6.3-astra` | `frontier` | Top reasoning accuracy over conflicting or multi-hop retrieved context up to 256K+ — https://openai.com/business/pricing/#api · https://artificialanalysis.ai/ |
| `gpt-6.2-sol` | `good` | Strong grounded Q&A accuracy and citation faithfulness for production RAG pipelines — https://openai.com/business/pricing/#api |
| `gpt-6-luna` | `budget` | Low-cost answer synthesis when top-k retrieved chunks are short and unambiguous — https://openai.com/business/pricing/#api |
| `claude-fable-5-2` | `frontier` | 1M-token flat-rate context window with strongest multi-document reasoning and low hallucination — https://platform.claude.com/docs/en/models/overview |
| `claude-sonnet-5-5` | `good` | 1M-token flat-rate context window + 95% prompt-cache read discount for large RAG corpora — https://platform.claude.com/docs/en/about-claude/pricing |
| `claude-haiku-5-5` | `budget` | Fast top-k chunk Q&A; 5x price step-up above 100K prompt tokens makes it less suited to huge stuffed contexts — https://platform.claude.com/docs/en/about-claude/pricing#long-context-pricing |
| `gemini-4-carbon` | `frontier` | 1M-token context with native PDF/document token ingestion and highest factual accuracy — https://ai.google.dev/gemini-api/docs/models |
| `gemini-4-hydrogen` | `good` | 1M-token context with implicit caching ($0.075/1M) ideal for repeated RAG corpora — https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen |
| `gemini-3.5-flash-lite` | `budget` | Cost-efficient grounded Q&A over pre-filtered short passages — https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite |
| `mistral-large-latest` | `good` | 1M-token context with native Document QnA and 59.4% SWE-Atlas-QnA codebase retrieval Q&A — https://docs.mistral.ai/models/mistral-large-4-0 |
| `mistral-small-latest` | `good` | 256K context window with native Document QnA feature — https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| `ministral-3b-latest` | `budget` | 256K context window, 3B dense capacity suited only to simple factoid lookup (Performance 1/4) — https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| `deepseek-v4-pro` | `frontier` | 1M-token context + $0.044/1M automatic KV cache hits for deep multi-hop document Q&A — https://api-docs.deepseek.com/quick_start/pricing/ |
| `deepseek-flash` | `good` | 1M-token context + $0.006/1M cache hits for high-volume RAG chatbots — https://api-docs.deepseek.com/quick_start/pricing/ |
| `moonshotai/Kimi-K3.1-Pro` | `frontier` | 1M-token context, state-of-the-art 64.4 on OfficeQA Pro v2 & 8.3% Hallu Bench Hard — https://www.together.ai/models/kimi-k3-1-pro |
| `meta-models/Muse-Glimmer-30B` | `good` | 128K+ interleaved global/sliding-window context recommended in Together's RAG workflow guide — https://www.together.ai/models/muse-glimmer |
| `Qwen/Qwen3.5-9B` | `budget` | 262K context scoring 63.0% AA-LCR and 55.2% LongBench v2 (solid for 9B, below 30B+/frontier synthesis) — https://www.together.ai/models/qwen3-5-9b |

### 6. Agentic / multi-step (`agentic`)

| Model ID | Tier | Evidence & Source (checked 2026-12-16) |
|---|---|---|
| `gpt-6.3-astra` | `frontier` | 67.3% Terminal-Bench 4.1; flagship long-horizon reasoning and persistent multi-tool execution — https://openai.com/business/pricing/#api |
| `gpt-6.2-sol` | `good` | OpenAI's designated everyday agentic tier (*"powering agents at scale"*) — https://openai.com/business/pricing/#api |
| `gpt-6-luna` | `budget` | Suitable for single-step leaf tool calls inside a router, not multi-turn autonomous planning — https://openai.com/business/pricing/#api |
| `claude-fable-5-2` | `frontier` | 89.3% OSWorld 2.1 and 66.16% Terminal-Bench 4.1 (*"For demanding reasoning and long-horizon agentic work"*) — https://platform.claude.com/docs/en/models/overview |
| `claude-sonnet-5-5` | `good` | 80.1% OSWorld 2.1 and 63.9% Terminal-Bench 4.1; fast multi-step tool orchestration — https://platform.claude.com/docs/en/models/overview |
| `claude-haiku-5-5` | `budget` | 72.4% OSWorld 2.1, 40.0% Terminal-Bench 4.1; strong fast subagent, below `good` as a standalone planner — https://platform.claude.com/docs/en/models/overview |
| `gemini-4-carbon` | `frontier` | Google flagship built for *"autonomous multi-step agents, and long-decode generation up to 1M tokens"* — https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon |
| `gemini-4-hydrogen` | `good` | Google mid-tier built for *"everyday coding and agentic workflows"* — https://ai.google.dev/gemini-api/docs/models |
| `gemini-3.5-flash-lite` | `budget` | High-throughput worker model for simple single-step tool execution — https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite |
| `mistral-large-latest` | `good` | 1T MoE with native Agents & Connectors, 61.7% DeepSWE v1.1 / 28.3% Terminal-Bench 4 (below 65%+ `frontier` cutoff) — https://docs.mistral.ai/models/mistral-large-4-0 |
| `mistral-small-latest` | `budget` | 6.5B active MoE (Artificial Analysis Index ~13); handles single function calls, limited on long-horizon planning — https://docs.mistral.ai/models/mistral-small-4-0-26-03 · https://artificialanalysis.ai/ |
| `ministral-3b-latest` | `budget` | 3B dense edge model with basic Function Calling (Performance 1/4) — https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| `deepseek-v4-pro` | `frontier` | Flagship reasoning + tool calling (~76–87.9% Terminal-Bench 2.1 across evaluation harnesses) — https://api-docs.deepseek.com/quick_start/pricing/ |
| `deepseek-flash` | `good` | 83.3% OSWorld V2.1 (offline) and 61.1% Terminal-Bench 4.1 with parallel tool calls in V4.1-Flash-1214 — https://api-docs.deepseek.com/updates |
| `moonshotai/Kimi-K3.1-Pro` | `frontier` | 65.7% Terminal-Bench 4.0 and 92.7% BenchCAD tool-assisted workflows across 1M context — https://www.together.ai/models/kimi-k3-1-pro |
| `meta-models/Muse-Glimmer-30B` | `good` | Purpose-trained by Meta for *"always-on agents... many sequential tool calls, recover from failures"* (Terminal-Bench 2.1 & OSWorld-Verified) — https://www.together.ai/models/muse-glimmer |
| `Qwen/Qwen3.5-9B` | `budget` | 66.1% BFCL-V4 and 79.1% TAU2-Bench function calling, but 9B capacity limits unassisted multi-step error recovery — https://www.together.ai/models/qwen3-5-9b · https://gorilla.cs.berkeley.edu/leaderboard.html |

---

## Where I used judgement

1. **Quantitative cut-off rules for `code` and `agentic`:** Where standardized agentic/coding scores were published, I set **`frontier`** at **≥ 65% on Terminal-Bench 4.x** (or **≥ 85% on OSWorld 2.1** / **≥ 80% on SWE-bench Verified**), **`good`** at **~58–64% on Terminal-Bench 4.x** (or **~80% on OSWorld 2.1** / **≥ 60% DeepSWE**), and **`budget`** below that. This rule explains why `mistral-large-latest` (28.3% Terminal-Bench 4, 61.7% DeepSWE v1.1) lands in `good` rather than `frontier` for `code` and `agentic`, even though it is Mistral's flagship.
2. **Task-specific ceiling on `classification` vs. compounding error on `agentic` / `code`:** No public leaderboard isolates routine production ticket tagging or JSON field extraction. In practice, schema-constrained classification saturates much earlier than multi-step coding: Anthropic (`claude-haiku-5-5`), OpenAI (`gpt-6-luna`), and Google (`gemini-3.5-flash-lite`) all explicitly document high-volume classification/extraction as the primary target workload of their small models, so placing them in **`good`** for `classification` prevents over-recommending \$2–\$8/1M models for simple tagging while keeping those same small models in **`budget`** for `code` and `agentic` where step-level errors compound.
3. **Promoting `deepseek-flash` (V4.1-1214) and `meta-models/Muse-Glimmer-30B` to `good` on `agentic`:** Although `deepseek-flash` is DeepSeek's smaller model ($0.30/$1.20 Peak), DeepSeek's 2026-12-14 release notes report **61.1% on Terminal-Bench 4.1** and **83.3% on OSWorld V2.1**, matching `claude-sonnet-5-5` (63.9% / 80.1%). Similarly, Meta trained `Muse-Glimmer-30B` specifically for multi-step tool recovery (`good` on `agentic`), whereas for pure repository-scale `code` synthesis without an external spec I kept `Muse-Glimmer-30B` in `budget`.
4. **Demoting `claude-haiku-5-5` to `budget` on `rag` despite its 1M context window:** While Haiku 5.5 accepts up to 1M tokens, Anthropic applies a 5× price step-up above 100K prompt tokens ($0.50/$2.50 vs. $0.10/$0.50), and smaller models lose multi-hop recall faster over large stuffed contexts. Keeping Haiku 5.5 in `budget` for `rag` (while `good` for routine `summarisation` and `classification`) reflects how an engineering lead actually budgets a RAG pipeline.
