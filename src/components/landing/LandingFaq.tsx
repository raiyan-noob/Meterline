import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { PROVIDERS } from "@/lib/types";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Is my data stored?",
    answer:
      "When you click See my savings, we store only your structured workload numbers (model, request volume, token averages, task type, and caching/batch shares) and the computed report so your id link stays shareable. Your plain-English description is sent only to the intake model to pre-fill the form and is not saved in our database. Email, company, and role are saved in a separate private leads table only if you submit the post-results form, and are never queried or shown on public report pages.",
  },
  {
    question: "How accurate is this?",
    answer: `Every per-token rate, prompt-caching rate, and batch discount comes directly from official provider pricing pages, and every recommended model links straight to its source page. Quality tiers per task type are mapped from public benchmarks. Real-world savings still depend on your exact prompts and edge cases — always spot-check outputs before switching production traffic.`,
  },
  {
    question: "Why is this free?",
    answer:
      "Meterline helps higher-spend teams reduce LLM costs further with a flat 20% committed-capacity discount off list rates. Teams with over $1,000/month in savings are offered an optional 15-minute call; teams already running lean (under $50/month left on the table) are told honestly that their setup is already efficient.",
  },
  {
    question: "Do I need to know my token counts?",
    answer:
      "No. You can describe your usage in plain English (for example, '50k support chats/month with a long system prompt') and we'll pre-fill documented defaults while badging every estimated field as 'inferred' so you can review and edit before calculating. You can also skip AI intake and fill in the manual form directly.",
  },
  {
    question: "Which providers do you cover?",
    answer: `We cover ${PROVIDERS.length} providers and ${MODEL_CATALOG.length} active models across flagship, mid, and small tiers: OpenAI, Anthropic, Google (Gemini), Mistral, DeepSeek, and open-weight models hosted on Together AI.`,
  },
];

export function LandingFaq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="space-y-4 scroll-mt-8"
    >
      <div className="space-y-1">
        <h2 id="faq-heading" className="text-xl font-bold">
          Frequently asked questions
        </h2>
        <p className="text-sm text-base-content/70">
          How pricing, privacy, and recommendations work under the hood.
        </p>
      </div>

      <div className="space-y-2.5">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="collapse collapse-arrow meterline-surface border border-base-300/80 shadow-sm hover:border-primary/40 open:border-primary/45 open:shadow-md"
          >
            <summary className="collapse-title font-semibold text-sm sm:text-base cursor-pointer">
              {item.question}
            </summary>
            <div className="collapse-content text-sm text-base-content/80 leading-relaxed">
              <p>{item.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
