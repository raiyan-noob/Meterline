import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto space-y-10">
        <nav
          aria-label="Report navigation"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-4"
        >
          <Link href="/" className="text-lg font-bold tracking-tight">
            Meterline
          </Link>
          <Link href="/" className="btn btn-outline btn-sm">
            Analyze a workload
          </Link>
        </nav>

        <div className="card bg-base-100 border border-base-300 shadow-sm max-w-lg mx-auto">
          <div className="card-body items-center text-center gap-3 p-8">
            <span className="badge badge-soft badge-warning font-mono">404</span>
            <h1 className="text-2xl font-bold">Report not found</h1>
            <p className="text-sm text-base-content/75">
              This cost report link doesn&apos;t exist or may have been mistyped.
            </p>
            <div className="card-actions pt-2">
              <Link href="/" className="btn btn-primary btn-sm">
                Calculate a new LLM cost report
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
