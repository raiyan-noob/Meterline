export default function ReportLoading() {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-8 sm:py-12">
      <div
        className="max-w-4xl mx-auto space-y-8"
        aria-busy="true"
        aria-label="Loading cost report"
      >
        <div className="flex items-center justify-between border-b border-base-300 pb-4">
          <div className="skeleton h-6 w-28" />
          <div className="skeleton h-8 w-40" />
        </div>

        <div className="space-y-3">
          <div className="skeleton h-6 w-44" />
          <div className="skeleton h-10 w-3/4 max-w-md" />
          <div className="skeleton h-4 w-64" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-28 w-full" />
        </div>

        <div className="skeleton h-56 w-full" />
        <div className="skeleton h-64 w-full" />
      </div>
    </main>
  );
}
