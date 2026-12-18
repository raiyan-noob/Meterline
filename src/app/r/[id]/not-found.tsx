import Link from "next/link";

export default function ReportNotFound() {
  return (
    <div className="card bg-base-100 border border-base-300 shadow-sm max-w-lg mx-auto">
      <div className="card-body items-center text-center gap-3 p-8">
        <span className="badge badge-soft badge-warning">404</span>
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
  );
}
