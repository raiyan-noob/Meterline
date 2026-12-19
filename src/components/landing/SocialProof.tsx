const MOCKED_QUOTES = [
  {
    quote: "Cut our tagging pipeline bill by 71% in an afternoon.",
    attribution: "Head of Eng, Series A fintech (mocked)",
  },
  {
    quote: "Every number links to the pricing page. That's why I trusted it.",
    attribution: "Founding engineer (mocked)",
  },
] as const;

export function SocialProof() {
  return (
    <section
      aria-labelledby="social-proof-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="social-proof-heading" className="text-xl font-bold">
          What teams check first
        </h2>
        <span className="badge badge-warning badge-soft badge-sm">
          Mocked placeholder · not real customer quotes
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MOCKED_QUOTES.map((item) => (
          <figure
            key={item.attribution}
            className="card meterline-surface meterline-surface-hover border border-base-300/80 shadow-sm"
          >
            <div className="card-body gap-3 p-5">
              <blockquote className="text-sm sm:text-base leading-relaxed text-base-content/90">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="flex items-center justify-between gap-2 text-xs text-base-content/75">
                <span>— {item.attribution}</span>
                <span className="badge badge-ghost badge-xs">Mocked</span>
              </figcaption>
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}
