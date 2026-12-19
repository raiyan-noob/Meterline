"use client";

import Link from "next/link";

export default function ReportError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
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

        <div
          role="alert"
          className="card bg-base-100 border border-base-300 shadow-sm max-w-lg mx-auto"
        >
          <div className="card-body items-center text-center gap-3 p-8">
            <span className="badge badge-soft badge-error">
              Temporary error
            </span>
            <h1 className="text-2xl font-bold">Could not load this report</h1>
            <p className="text-sm text-base-content/75">
              We had trouble loading the saved report. Please retry or run a
              fresh calculation.
            </p>
            <div className="card-actions flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => retry()}
              >
                Try again
              </button>
              <Link href="/" className="btn btn-outline btn-sm">
                Start a new report
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
