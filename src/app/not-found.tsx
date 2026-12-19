import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-12 sm:py-20 flex items-center justify-center">
      <div className="card bg-base-100 border border-base-300 shadow-sm w-full max-w-md">
        <div className="card-body items-center text-center gap-3 p-8">
          <span className="badge badge-soft badge-warning font-mono">404</span>
          <h1 className="text-2xl font-bold">Page not found</h1>
          <p className="text-sm text-base-content/75">
            The page you requested doesn&apos;t exist. Head back to the
            calculator to analyze your LLM spend.
          </p>
          <div className="card-actions pt-2">
            <Link href="/" className="btn btn-primary btn-sm">
              Back to Meterline
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
