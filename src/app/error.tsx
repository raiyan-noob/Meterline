"use client";

import Link from "next/link";

export default function AppError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-12 sm:py-20 flex items-center justify-center">
      <div
        role="alert"
        className="card bg-base-100 border border-base-300 shadow-sm w-full max-w-md"
      >
        <div className="card-body items-center text-center gap-3 p-8">
          <span className="badge badge-soft badge-error">Error</span>
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-sm text-base-content/75">
            An unexpected error interrupted this page. Try again or return to
            the calculator.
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
              Back to calculator
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
