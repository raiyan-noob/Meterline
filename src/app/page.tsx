// Day 0 placeholder landing page. Real copy lives in LANDING_COPY.md.
export default function Home() {
  return (
    <main className="hero min-h-screen bg-base-200">
      <div className="hero-content text-center">
        <div className="max-w-xl">
          <h1 className="text-4xl font-bold sm:text-5xl">
            You&apos;re probably overpaying for your LLM API.
          </h1>
          <p className="py-6 text-base-content/80">
            Describe your workload in plain English. Get a sourced, line-by-line breakdown of
            cheaper models, caching and batch savings. No login.
          </p>
          <button type="button" className="btn btn-primary" disabled>
            Find my savings (coming soon)
          </button>
        </div>
      </div>
    </main>
  );
}
