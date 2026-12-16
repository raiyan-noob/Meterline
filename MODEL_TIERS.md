# Model Quality Tiers

> Tiers per task type: **frontier** (best available), **good** (meets "good enough is fine"), **budget** (meets "cheapest that works"). Each placement needs a public source. Fill on Day 1; encode in `src/lib/pricing/tiers.ts`.

## Quality requirement → allowed tiers

| User requirement | Allowed tiers |
|---|---|
| Must stay frontier | frontier |
| Good enough is fine | frontier, good |
| Cheapest that works | frontier, good, budget |

## Suggested evidence per task type

| Task type | Primary source | Secondary |
|---|---|---|
| Chat | LMArena text leaderboard — https://lmarena.ai/leaderboard | Artificial Analysis Intelligence Index — https://artificialanalysis.ai/ |
| Classification / extraction | Provider docs on structured output + Artificial Analysis | BFCL (function calling) — https://gorilla.cs.berkeley.edu/leaderboard.html |
| Summarisation | LMArena / Artificial Analysis | Provider model cards |
| Code generation | SWE-bench — https://www.swebench.com/ | Aider leaderboard — https://aider.chat/docs/leaderboards/ · LMArena WebDev |
| RAG / Q&A | Artificial Analysis long-context benchmarks | Provider context-window docs |
| Agentic / multi-step | τ-bench / BFCL / SWE-bench Verified | Provider agentic evals |

## Tiers

### Chat
| Model | Tier | Source |
|---|---|---|
| TODO | frontier | link (score, date) |

### Classification / extraction
| Model | Tier | Source |
|---|---|---|

### Summarisation
| Model | Tier | Source |
|---|---|---|

### Code generation
| Model | Tier | Source |
|---|---|---|

### RAG / Q&A
| Model | Tier | Source |
|---|---|---|

### Agentic / multi-step
| Model | Tier | Source |
|---|---|---|

## Where I used judgement

- TODO e.g. "No public benchmark isolates classification; I used X as a proxy because …"
- TODO cut-off rule, e.g. "frontier = within N Elo of #1 on date D".
