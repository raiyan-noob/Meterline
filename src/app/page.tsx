import { AmbientBackdrop, BrandMark } from "@/components/AmbientBackdrop";
import { EmbedSnippetCard } from "@/components/embed/EmbedSnippetCard";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { SocialProof } from "@/components/landing/SocialProof";
import { WorkloadForm } from "@/components/workload/WorkloadForm";
import { MODEL_CATALOG, PRICING_VERSION } from "@/lib/pricing/catalog";
import { PROVIDERS } from "@/lib/types";

export default function Home() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <main className="relative min-h-screen px-4 py-6 sm:py-10">
      <AmbientBackdrop />

      <div className="max-w-4xl mx-auto space-y-12">
        <nav
          aria-label="Primary navigation"
          className="meterline-surface sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-300/80 px-4 py-3 shadow-sm"
        >
          <a
            href="#top"
            className="text-lg transition-opacity hover:opacity-85"
          >
            <BrandMark />
          </a>
          <div className="flex items-center gap-2 sm:gap-4 text-sm">
            <a
              href="#calculator"
              className="btn btn-ghost btn-xs sm:btn-sm font-medium"
            >
              Calculator
            </a>
            <a
              href="#faq"
              className="btn btn-ghost btn-xs sm:btn-sm font-medium"
            >
              FAQ
            </a>
            <a
              href="#calculator"
              className="btn btn-primary btn-sm meterline-cta group"
            >
              <span>Find my savings</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              >
                →
              </span>
            </a>
          </div>
        </nav>

        <header
          id="top"
          className="text-center max-w-2xl mx-auto space-y-5 pt-4 sm:pt-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-base-100/85 px-3.5 py-1.5 text-xs font-medium text-base-content shadow-xs backdrop-blur-sm">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-success"
            />
            <span>Meterline · Free LLM Cost Optimizer</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.12]">
            Want the best deal for your{" "}
            <span className="bg-gradient-to-r from-primary to-success bg-clip-text text-transparent">
              daily LLM API usage?
            </span>
          </h1>

          <p className="text-base text-base-content/80 sm:text-lg leading-relaxed">
            Describe your workload in plain English. Get a sourced, line-by-line
            breakdown of cheaper models, caching, batch, and routing savings in
            30 seconds.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href="#calculator"
              className="btn btn-primary btn-md meterline-cta group"
            >
              <span>Find my savings</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-1"
              >
                →
              </span>
            </a>
            <a
              href="#faq"
              className="btn btn-outline btn-md bg-base-100/75 hover:bg-base-100"
            >
              How accuracy &amp; privacy work
            </a>
          </div>

          <ul
            aria-label="Catalog highlights"
            className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs text-base-content/75"
          >
            <li className="rounded-full border border-base-300/80 bg-base-100/75 px-3 py-1 backdrop-blur-sm transition-colors hover:border-primary/40">
              {MODEL_CATALOG.length} verified models
            </li>
            <li className="rounded-full border border-base-300/80 bg-base-100/75 px-3 py-1 backdrop-blur-sm transition-colors hover:border-primary/40">
              {PROVIDERS.length} providers
            </li>
            <li className="rounded-full border border-base-300/80 bg-base-100/75 px-3 py-1 backdrop-blur-sm transition-colors hover:border-primary/40">
              Prices checked {PRICING_VERSION}
            </li>
            <li className="rounded-full border border-base-300/80 bg-base-100/75 px-3 py-1 backdrop-blur-sm transition-colors hover:border-primary/40">
              No login required
            </li>
          </ul>
        </header>

        <div id="calculator" className="scroll-mt-24">
          <WorkloadForm />
        </div>

        <SocialProof />

        <LandingFaq />

        <EmbedSnippetCard siteUrl={siteUrl} />

        <footer className="border-t border-base-300/80 pt-6 pb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-base-content/75">
          <p>
            Meterline · Deterministic cost math (model switch → routing →
            caching → batch) · Prices checked {PRICING_VERSION}
          </p>
          <a href="#calculator" className="link link-hover font-medium">
            Back to calculator ↑
          </a>
        </footer>
      </div>
    </main>
  );
}
