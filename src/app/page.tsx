import { WorkloadForm } from "@/components/workload/WorkloadForm";

export default function Home() {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-10 sm:py-14">
      <div className="max-w-4xl mx-auto space-y-10">
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="badge badge-primary badge-soft font-medium">
            Meterline · Free LLM Cost Optimizer
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Want the best deal for your daily LLM API usage?
          </h1>
          <p className="text-base text-base-content/80 sm:text-lg">
            Describe your workload and get a sourced, line-by-line breakdown of
            cheaper models, caching, batch, and routing savings. No login.
          </p>
        </header>

        <WorkloadForm />
      </div>
    </main>
  );
}
