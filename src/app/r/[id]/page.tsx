import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AmbientBackdrop, BrandMark } from "@/components/AmbientBackdrop";
import { HeadlineStats } from "@/components/report/HeadlineStats";
import { LeadCaptureForm } from "@/components/report/LeadCaptureForm";
import { LeverChartSection } from "@/components/report/LeverChartSection";
import { LineBreakdown } from "@/components/report/LineBreakdown";
import { SavingsBandBanner } from "@/components/report/SavingsBandBanner";
import { ShareButtons } from "@/components/report/ShareButtons";
import { formatUsd } from "@/lib/format";
import { getReportById } from "@/lib/server/reports";

export async function generateMetadata({
  params,
}: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const report = await getReportById(id);

  if (!report) {
    return {
      title: "Report not found | Meterline",
      description: "This Meterline LLM cost optimization report could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const { result } = report;
  const lineCount = result.lines.length;
  const pipelineLabel = lineCount === 1 ? "pipeline" : "pipelines";
  const pct = Math.round(result.savingsPercent);

  const title =
    result.savingsBand === "efficient"
      ? "Already lean LLM setup — Meterline Cost Report"
      : `Save ${formatUsd(result.annualSavings)}/yr on LLM spend — Meterline Report`;

  const description =
    result.savingsBand === "efficient"
      ? `Current spend ${formatUsd(result.currentMonthly)}/mo across ${lineCount} ${pipelineLabel}. Under $50/mo in self-serve savings at official ${report.pricingVersion} list prices.`
      : `Cut LLM spend from ${formatUsd(result.currentMonthly)}/mo to ${formatUsd(result.optimisedMonthly)}/mo (-${pct}%) across ${lineCount} ${pipelineLabel}. Official prices checked ${report.pricingVersion}.`;

  // Deliberately omit `images` on openGraph/twitter so Next.js wires the colocated
  // `opengraph-image.tsx` for both Open Graph and Twitter summary_large_image cards.
  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Meterline",
      url: `/r/${report.id}`,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

function ReportLoadingShell() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading report">
      <div className="skeleton h-10 w-64" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="skeleton h-28 w-full" />
        <div className="skeleton h-28 w-full" />
        <div className="skeleton h-28 w-full" />
      </div>
      <div className="skeleton h-64 w-full" />
    </div>
  );
}

async function ReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getReportById(id);

  if (!report) {
    notFound();
  }

  const createdDate = new Date(report.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-primary badge-soft font-medium">
            LLM Cost Report
          </span>
          <span className="badge badge-ghost badge-sm font-mono">
            #{report.id}
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
          Your LLM cost optimization breakdown
        </h1>
        <p className="text-sm text-base-content/70">
          Generated {createdDate} (UTC) · Official list prices checked{" "}
          {report.pricingVersion} · Engine v{report.engineVersion}
        </p>
        <div className="pt-1">
          <ShareButtons
            reportId={report.id}
            annualSavings={report.result.annualSavings}
            savingsPercent={report.result.savingsPercent}
            savingsBand={report.result.savingsBand}
            siteUrl={siteUrl}
          />
        </div>
      </header>

      <HeadlineStats result={report.result} />

      <SavingsBandBanner result={report.result} />

      <LeverChartSection
        leverTotals={report.result.leverTotals}
        monthlySavings={report.result.monthlySavings}
      />

      <LineBreakdown lines={report.result.lines} />

      <LeadCaptureForm
        reportId={report.id}
        savingsBand={report.result.savingsBand}
      />
    </div>
  );
}

export default function ReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <main className="relative min-h-screen px-4 py-6 sm:py-10">
      <AmbientBackdrop />

      <div className="max-w-4xl mx-auto space-y-8">
        <nav
          aria-label="Report navigation"
          className="meterline-surface sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-300/80 px-4 py-3 shadow-sm"
        >
          <Link
            href="/"
            className="text-lg transition-opacity hover:opacity-85"
          >
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="btn btn-outline btn-sm bg-base-100/75 hover:bg-base-100"
          >
            Analyze another workload
          </Link>
        </nav>

        <Suspense fallback={<ReportLoadingShell />}>
          <ReportContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
