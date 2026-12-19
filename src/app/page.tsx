import { LandingFaq } from "@/components/landing/LandingFaq";
import { SocialProof } from "@/components/landing/SocialProof";
import { WorkloadForm } from "@/components/workload/WorkloadForm";
import { MODEL_CATALOG, PRICING_VERSION } from "@/lib/pricing/catalog";
import { PROVIDERS } from "@/lib/types";

export default function Home() {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto space-y-12">
        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-4"
        >
          <a href="#top" className="text-lg font-bold tracking-tight">
            Meterline
          </a>
          <div className="flex items-center gap-2 sm:gap-4 text-sm">
            <a href="#calculator" className="link link-hover">
              Calculator
            </a>
            <a href="#faq" className="link link-hover">
              FAQ
            </a>
            <a href="#calculator" className="btn btn-primary btn-sm">
              Find my savings →
            </a>
          </div>
        </nav>

        <header
          id="top"
          className="text-center max-w-2xl mx-auto space-y-4 pt-2"
        >
          <p className="badge badge-primary badge-soft font-medium">
            Meterline · Free LLM Cost Optimizer
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Want the best deal for your daily LLM API usage?
          </h1>
          <p className="text-base text-base-content/80 sm:text-lg">
            Describe your workload in plain English. Get a sourced, line-by-line
            breakdown of cheaper models, caching, batch, and routing savings in
            30 seconds.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a href="#calculator" className="btn btn-primary">
              Find my savings →
            </a>
            <a href="#faq" className="btn btn-ghost">
              How accuracy &amp; privacy work
            </a>
          </div>
          <p className="text-xs text-base-content/65 pt-1">
            {MODEL_CATALOG.length} models · {PROVIDERS.length} providers ·
            Official prices checked {PRICING_VERSION} ·
          </p>
        </header>

        <div id="calculator" className="scroll-mt-6">
          <WorkloadForm />
        </div>

        <SocialProof />

        <LandingFaq />

        <footer className="border-t border-base-300 pt-6 pb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-base-content/65">
          <p>
            Meterline · Deterministic cost math (model switch → routing →
            caching → batch) · Prices checked {PRICING_VERSION}
          </p>
          <a href="#calculator" className="link link-hover">
            Back to calculator ↑
          </a>
        </footer>
      </div>
    </main>
  );
}
