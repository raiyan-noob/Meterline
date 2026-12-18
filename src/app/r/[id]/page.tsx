import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HeadlineStats } from "@/components/report/HeadlineStats";
import { LeverChartSection } from "@/components/report/LeverChartSection";
import { LineBreakdown } from "@/components/report/LineBreakdown";
import { SavingsBandBanner } from "@/components/report/SavingsBandBanner";
import { getReportById } from "@/lib/server/reports";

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

  return (
    <div className="space-y-8">
      <header className="space-y-2">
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
      </header>

      <HeadlineStats result={report.result} />

      <SavingsBandBanner result={report.result} />

      <LeverChartSection
        leverTotals={report.result.leverTotals}
        monthlySavings={report.result.monthlySavings}
      />

      <LineBreakdown lines={report.result.lines} />
    </div>
  );
}

export default function ReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <nav
          aria-label="Report navigation"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-4"
        >
          <Link href="/" className="text-lg font-bold tracking-tight">
            Meterline
          </Link>
          <Link href="/" className="btn btn-outline btn-sm">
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
